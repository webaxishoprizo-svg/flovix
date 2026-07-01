const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const auth = require('../middleware/auth');
const { query, checkPg, nedb } = require('../db');
const aiService = require('../services/ai.service');

const chatDb = {
  async getSessions(merchantId) {
    const pg = await checkPg();
    if (pg) {
      const { rows } = await query(`SELECT * FROM chat_sessions WHERE merchant_id=$1 ORDER BY updated_at DESC LIMIT 20`, [merchantId]);
      return rows;
    }
    const dbs = nedb.get();
    const sessions = await dbs.chat_sessions.find({ $or: [{ merchant_id: merchantId }, { merchantId }] }, { updated_at: -1 });
    return sessions.slice(0, 20);
  },
  async createSession(merchantId, title) {
    const pg = await checkPg();
    if (pg) {
      const { rows } = await query(`INSERT INTO chat_sessions (merchant_id, title) VALUES ($1,$2) RETURNING *`, [merchantId, title]);
      return rows[0];
    }
    const id = uuidv4();
    const dbs = nedb.get();
    return dbs.chat_sessions.insert({ _id: id, id, merchant_id: merchantId, merchantId, title });
  },
  async getMessages(sessionId) {
    const pg = await checkPg();
    if (pg) {
      const { rows } = await query(`SELECT * FROM messages WHERE session_id=$1 ORDER BY created_at ASC`, [sessionId]);
      return rows;
    }
    const dbs = nedb.get();
    const msgs = await dbs.messages.find({ $or: [{ session_id: sessionId }, { sessionId }] }, { created_at: 1 });
    return msgs;
  },
  async insertMessage(sessionId, role, content) {
    const pg = await checkPg();
    if (pg) {
      const { rows } = await query(`INSERT INTO messages (session_id, role, content) VALUES ($1,$2,$3) RETURNING *`, [sessionId, role, content]);
      return rows[0];
    }
    const id = uuidv4();
    const dbs = nedb.get();
    return dbs.messages.insert({ _id: id, id, session_id: sessionId, sessionId, role, content });
  },
  async updateSessionTitle(sessionId, title) {
    const pg = await checkPg();
    if (pg) {
      await query(`UPDATE chat_sessions SET title=$1, updated_at=NOW() WHERE id=$2`, [title, sessionId]);
    } else {
      const dbs = nedb.get();
      await dbs.chat_sessions.update({ _id: sessionId }, { title });
    }
  },
  async getLatestScore(merchantId) {
    const pg = await checkPg();
    if (pg) {
      const { rows } = await query(`SELECT score FROM audits WHERE merchant_id=$1 AND status='completed' ORDER BY created_at DESC LIMIT 1`, [merchantId]);
      return rows[0]?.score;
    }
    const dbs = nedb.get();
    const audits = await dbs.audits.find({ $or: [{ merchant_id: merchantId }, { merchantId }], status: 'completed' }, { created_at: -1 });
    return audits[0]?.score;
  },
};

router.get('/sessions', auth, async (req, res) => {
  const merchantId = req.merchant.id || req.merchant._id;
  const sessions = await chatDb.getSessions(merchantId);
  res.json(sessions.map(s => ({ ...s, id: s.id || s._id })));
});

router.post('/sessions', auth, async (req, res) => {
  const merchantId = req.merchant.id || req.merchant._id;
  const session = await chatDb.createSession(merchantId, req.body.title || 'New Chat');
  res.json({ ...session, id: session.id || session._id });
});

router.get('/sessions/:sid/messages', auth, async (req, res) => {
  const msgs = await chatDb.getMessages(req.params.sid);
  res.json(msgs.map(m => ({ ...m, id: m.id || m._id })));
});

router.post('/sessions/:sid/messages', auth, async (req, res) => {
  const { content } = req.body;
  if (!content?.trim()) return res.status(400).json({ error: 'Content required' });
  const merchantId = req.merchant.id || req.merchant._id;

  const userMsg = await chatDb.insertMessage(req.params.sid, 'user', content);
  const [score, history] = await Promise.all([
    chatDb.getLatestScore(merchantId),
    chatDb.getMessages(req.params.sid),
  ]);

  const aiReply = await aiService.chatWithAssistant(
    [...history, { role: 'user', content }],
    { score, shopDomain: req.merchant.shop_domain || req.merchant.shopDomain, plan: req.merchant.plan }
  );

  const assistantMsg = await chatDb.insertMessage(req.params.sid, 'assistant', aiReply);

  if (history.length <= 1) {
    await chatDb.updateSessionTitle(req.params.sid, content.slice(0, 45) + (content.length > 45 ? '...' : ''));
  }

  res.json({
    userMessage: { ...userMsg, id: userMsg.id || userMsg._id },
    assistantMessage: { ...assistantMsg, id: assistantMsg.id || assistantMsg._id },
  });
});

router.post('/quick', auth, async (req, res) => {
  const { message } = req.body;
  if (!message) return res.status(400).json({ error: 'Required' });
  const merchantId = req.merchant.id || req.merchant._id;
  const score = await chatDb.getLatestScore(merchantId);
  const reply = await aiService.chatWithAssistant(
    [{ role: 'user', content: message }],
    { score, shopDomain: req.merchant.shop_domain || req.merchant.shopDomain, plan: req.merchant.plan }
  );
  res.json({ response: reply });
});

module.exports = router;
