require('dotenv').config();

// Crash-proof handlers - must be first
process.on('uncaughtException', (err) => {
  console.error('[Flovix] Uncaught exception:', err.message);
  // Don't exit - keep server running
});
process.on('unhandledRejection', (reason) => {
  console.error('[Flovix] Unhandled rejection:', reason?.message || reason);
});

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const rateLimit = require('express-rate-limit');

const app = express();
const PORT = process.env.PORT || 3001;

// Security & performance middleware
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({
  origin: [
    process.env.FRONTEND_URL,
    'http://localhost:3000',
    'https://flovixai-746410734174.asia-south1.run.app',
    /\.vercel\.app$/,
  ].filter(Boolean),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
}));
app.use(compression());
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '10mb' }));

// Rate limiting
const apiLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 500, standardHeaders: true, legacyHeaders: false });
const aiLimiter = rateLimit({ windowMs: 60 * 1000, max: 60, message: { error: 'Too many AI requests, please slow down' } });
const auditLimiter = rateLimit({ windowMs: 60 * 1000, max: 5, message: { error: 'Too many audit requests' } });

app.use('/api/', apiLimiter);
app.use('/api/chat', aiLimiter);
app.use('/api/audits/run', auditLimiter);

// Routes
app.use('/api/auth',      require('./routes/auth'));
app.use('/api/audits',    require('./routes/audits'));
app.use('/api/issues',    require('./routes/issues'));
app.use('/api/chat',      require('./routes/chat'));

const { reportsRouter, competitorsRouter, notificationsRouter, dashboardRouter } = require('./routes/misc');
app.use('/api/reports',       reportsRouter);
app.use('/api/competitors',   competitorsRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/dashboard',     dashboardRouter);

// Shopify webhook handler
app.post('/webhooks/shopify/:topic', express.raw({ type: 'application/json' }), async (req, res) => {
  try {
    const crypto = require('crypto');
    const hmac = req.headers['x-shopify-hmac-sha256'];
    const digest = crypto.createHmac('sha256', process.env.SHOPIFY_API_SECRET || '')
      .update(req.body).digest('base64');
    if (hmac && digest !== hmac) return res.status(401).send('Unauthorized');

    const topic = req.params.topic;
    const shop = req.headers['x-shopify-shop-domain'];
    console.log(`[Webhook] ${topic} from ${shop}`);

    if (topic === 'app-uninstalled') {
      const { checkPg, nedb, query } = require('./db');
      const pg = await checkPg();
      if (pg) {
        await query(`UPDATE merchants SET status='uninstalled', access_token=NULL WHERE shop_domain=$1`, [shop]);
      } else {
        await nedb.get().merchants.update(
          { $or: [{ shop_domain: shop }, { shopDomain: shop }] },
          { status: 'uninstalled', access_token: null }
        );
      }
    }
    res.status(200).send('OK');
  } catch (err) {
    console.error('Webhook error:', err.message);
    res.status(500).send('Error');
  }
});

// Health check
app.get('/health', async (req, res) => {
  let dbStatus = 'nedb';
  try {
    const { checkPg } = require('./db');
    const pg = await Promise.race([
      checkPg(),
      new Promise(r => setTimeout(() => r(false), 1000))
    ]);
    dbStatus = pg ? 'supabase-pg' : 'nedb';
  } catch { dbStatus = 'nedb'; }

  res.json({
    status: 'ok',
    db: dbStatus,
    service: 'flovix-backend',
    version: '2.0.0',
    env: process.env.NODE_ENV || 'development',
    uptime: Math.floor(process.uptime()) + 's',
  });
});

// 404
app.use((req, res) => res.status(404).json({ error: 'Endpoint not found' }));

// Error handler
app.use((err, req, res, next) => {
  console.error('[Flovix Error]', err.message);
  res.status(500).json({
    error: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message
  });
});

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🚀 Flovix backend v2.0 running on port ${PORT}`);
  console.log(`   Environment : ${process.env.NODE_ENV || 'development'}`);
  console.log(`   Database    : Supabase PostgreSQL (NeDB fallback)`);
  console.log(`   AI          : Vertex AI Gemini (${process.env.VERTEX_PROJECT_ID || 'not configured'})`);
  console.log(`   Email       : Gmail SMTP (${process.env.SMTP_USER || 'not configured'})`);
  console.log(`   Shopify     : ${process.env.SHOPIFY_API_KEY ? 'configured ✅' : 'not configured'}\n`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} already in use. Try PORT=${parseInt(PORT)+1}`);
    process.exit(1);
  }
  console.error('Server error:', err.message);
});

module.exports = app;

// AI status endpoint
app.get('/api/ai/status', async (req, res) => {
  try {
    const { getAIStatus, callGemini } = require('./services/ai.service');
    const status = getAIStatus();

    // Try a live ping to Gemini
    const testReply = await Promise.race([
      callGemini('Reply with exactly the word: CONNECTED'),
      new Promise(r => setTimeout(() => r(null), 8000)),
    ]);

    res.json({
      ...status,
      live: !!testReply,
      testResponse: testReply ? testReply.trim().substring(0, 30) : null,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.json({ ready: false, live: false, error: err.message });
  }
});
