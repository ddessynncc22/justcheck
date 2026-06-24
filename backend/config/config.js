const dotenv = require('dotenv');
dotenv.config();

module.exports = {
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/cafe-saas',
  jwtSecret: process.env.JWT_SECRET || 'fallback-secret',
  jwtExpire: process.env.JWT_EXPIRE || '7d',
  jwtCookieExpire: parseInt(process.env.JWT_COOKIE_EXPIRE) || 7,
  stripeSecretKey: process.env.STRIPE_SECRET_KEY,
  smtp: {
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT) || 2525,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
  fromEmail: process.env.FROM_EMAIL || 'noreply@cafesaas.com',
  fromName: process.env.FROM_NAME || 'CafeSaaS',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:3000',
};
