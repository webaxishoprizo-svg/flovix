const jwt = require('jsonwebtoken');
const { query, checkPg, nedb } = require('../db');
const { cache } = require('../services/redis.service');

module.exports = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'No token' });
    const { merchantId } = jwt.verify(token, process.env.JWT_SECRET || 'flovix_dev_secret_2024');

    let merchant = await cache.get(`merchant:${merchantId}`);
    if (!merchant) {
      const pg = await checkPg();
      if (pg) {
        const { rows } = await query(`SELECT * FROM merchants WHERE id=$1`, [merchantId]);
        merchant = rows[0];
      } else {
        const dbs = nedb.get();
        merchant = await dbs.merchants.findOne({ $or: [{ _id: merchantId }, { id: merchantId }] });
        if (merchant) merchant.id = merchant._id || merchant.id;
      }
      if (!merchant) return res.status(401).json({ error: 'Merchant not found' });
      await cache.set(`merchant:${merchantId}`, merchant, 300);
    }
    req.merchant = merchant;
    next();
  } catch (e) {
    res.status(401).json({ error: 'Invalid token' });
  }
};
