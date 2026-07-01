const nodemailer = require('nodemailer');

let transporter = null;
const getTransporter = () => {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: false,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 8000,
    });
  }
  return transporter;
};

const sendEmail = async ({ to, subject, html }) => {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) return;
  try {
    await getTransporter().sendMail({
      from: process.env.SMTP_FROM || `Flovix <${process.env.SMTP_USER}>`,
      to, subject, html,
    });
    console.log(`📧 Email sent to ${to}`);
  } catch (err) {
    console.error('Email error:', err.message);
  }
};

const sendAuditComplete = (merchant, audit) => {
  if (!merchant?.email) return Promise.resolve();
  const color = audit.score >= 75 ? '#16a34a' : audit.score >= 60 ? '#ca8a04' : '#dc2626';
  return sendEmail({
    to: merchant.email,
    subject: `Your Flovix Audit is Ready — Score: ${audit.score}/100`,
    html: `<div style="font-family:Inter,sans-serif;max-width:600px;margin:0 auto;background:#f8f7f4;padding:24px">
      <div style="background:#0a0a0a;border-radius:12px;padding:20px;text-align:center;margin-bottom:20px">
        <h1 style="color:#fff;margin:0;font-size:22px">⚡ Flovix</h1>
      </div>
      <div style="background:#fff;border-radius:12px;padding:24px;border:1px solid #e5e4de">
        <h2 style="color:#0a0a0a;margin-top:0">Audit Complete</h2>
        <p style="color:#9b9890">Your store health scan for <strong>${merchant.shop_domain || merchant.shopDomain}</strong> is ready.</p>
        <div style="text-align:center;padding:20px 0">
          <span style="font-size:60px;font-weight:800;color:${color}">${audit.score}</span>
          <span style="font-size:22px;color:#9b9890">/100</span>
        </div>
        <p style="color:#9b9890">${audit.summary}</p>
        <a href="${process.env.FRONTEND_URL}/dashboard" style="display:inline-block;background:#0a0a0a;color:#fff;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:600;margin-top:12px">View Report →</a>
      </div>
    </div>`,
  });
};

const sendWeeklyReport = (merchant, data) => {
  if (!merchant?.email) return Promise.resolve();
  const s = data.summary || {};
  return sendEmail({
    to: merchant.email,
    subject: `Your Weekly Flovix Report`,
    html: `<div style="font-family:Inter,sans-serif;max-width:600px;margin:0 auto;background:#f8f7f4;padding:24px">
      <div style="background:#0a0a0a;border-radius:12px;padding:20px;text-align:center;margin-bottom:20px">
        <h1 style="color:#fff;margin:0;font-size:22px">⚡ Flovix Weekly</h1>
      </div>
      <div style="background:#fff;border-radius:12px;padding:24px;border:1px solid #e5e4de">
        <h2 style="margin-top:0;color:#0a0a0a">Weekly Store Health Report</h2>
        <div style="display:flex;gap:12px;margin:20px 0">
          <div style="flex:1;background:#f8f7f4;border-radius:10px;padding:14px;text-align:center">
            <div style="font-size:28px;font-weight:800;color:#0a0a0a">${s.storeScore || 0}</div>
            <div style="font-size:11px;color:#9b9890">Store Score</div>
          </div>
          <div style="flex:1;background:#fee2e2;border-radius:10px;padding:14px;text-align:center">
            <div style="font-size:28px;font-weight:800;color:#dc2626">${s.openIssues || 0}</div>
            <div style="font-size:11px;color:#9b9890">Open Issues</div>
          </div>
          <div style="flex:1;background:#dcfce7;border-radius:10px;padding:14px;text-align:center">
            <div style="font-size:28px;font-weight:800;color:#16a34a">${s.fixedIssues || 0}</div>
            <div style="font-size:11px;color:#9b9890">Fixed</div>
          </div>
        </div>
        <a href="${process.env.FRONTEND_URL}/dashboard/reports" style="display:inline-block;background:#0a0a0a;color:#fff;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:600">View Full Report →</a>
      </div>
    </div>`,
  });
};

module.exports = { sendEmail, sendAuditComplete, sendWeeklyReport };
