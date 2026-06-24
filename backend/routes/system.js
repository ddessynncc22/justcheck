const express = require('express');
const router = express.Router();
const { getSystemHealth, getStatusPage } = require('../controllers/systemController');
const { protect, superadminOnly } = require('../middleware/auth');

router.get('/health', protect, superadminOnly, getSystemHealth);
router.get('/status', getStatusPage);

module.exports = router;
