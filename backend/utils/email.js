const nodemailer = require('nodemailer');
const config = require('../config/config');

const transporter = config.smtp.host ? nodemailer.createTransport({
  host: config.smtp.host, port: config.smtp.port,
  auth: { user: config.smtp.user, pass: config.smtp.pass },
}) : null;

const sendMail = async ({ to, subject, html }) => {
  if (!transporter) return console.warn('SMTP not configured, skipping email');
  try {
    await transporter.sendMail({ from: `"${config.fromName}" <${config.fromEmail}>`, to, subject, html });
  } catch (err) {
    console.error('Email send failed:', err.message);
  }
};

exports.sendLowStockAlert = async (email, cafeName, ingredients) => {
  const items = ingredients.map(i => `<li>${i.name} — ${i.currentStock} ${i.unit} (Min: ${i.minimumStock} ${i.unit})</li>`).join('');
  await sendMail({
    to: email, subject: `⚠️ Low Stock Alert — ${cafeName}`,
    html: `<h2>Low Stock Alert</h2><p>The following ingredients are running low at <strong>${cafeName}</strong>:</p><ul>${items}</ul><p>Please reorder soon to avoid running out.</p>`,
  });
};

exports.sendDailySummary = async (email, cafeName, stats) => {
  await sendMail({
    to: email, subject: `📊 Daily Summary — ${cafeName}`,
    html: `<h2>Daily Summary — ${cafeName}</h2>
      <p>Orders: <strong>${stats.orders}</strong></p>
      <p>Revenue: <strong>Rs. ${stats.revenue?.toLocaleString()}</strong></p>
      <p>Customers: <strong>${stats.customers}</strong></p>
      <p>Low Stock Items: <strong>${stats.lowStock}</strong></p>`,
  });
};

exports.sendBillingAlert = async (email, cafeName, message) => {
  await sendMail({
    to: email, subject: `💳 Billing Update — ${cafeName}`,
    html: `<h2>Billing Update</h2><p>${message}</p>`,
  });
};
