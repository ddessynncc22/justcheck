const express = require('express');
const router = express.Router();
const { login, superAdminLogin, getMe, updateProfile, changePassword, setupTwoFactor, verifyTwoFactor, disableTwoFactor } = require('../controllers/authController');
const { protect, superadminOnly } = require('../middleware/auth');
const { loginLimiter, authLimiter } = require('../middleware/rateLimiter');
router.post('/login', loginLimiter, login);
router.post('/superadmin-login', superAdminLogin);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);
router.put('/change-password', protect, changePassword);
router.post('/2fa/setup', protect, setupTwoFactor);
router.post('/2fa/verify', protect, verifyTwoFactor);
router.post('/2fa/disable', protect, disableTwoFactor);

module.exports = router;
