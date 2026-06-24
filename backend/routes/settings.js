const express = require('express');
const router = express.Router();
const { getSettings, updateSettings, getPrivacySettings, getNotificationPreferences, updateNotificationPreferences, getAuditLogs } = require('../controllers/settingsController');
const { protect } = require('../middleware/auth');
const { tenantAccess } = require('../middleware/tenantAccess');
const { roleCheck } = require('../middleware/roleCheck');

router.use(protect, tenantAccess);

router.get('/', roleCheck('owner', 'manager'), getSettings);
router.put('/', roleCheck('owner', 'manager'), updateSettings);
router.get('/privacy', roleCheck('owner', 'manager'), getPrivacySettings);
router.get('/notifications', roleCheck('owner', 'manager', 'cashier', 'waiter'), getNotificationPreferences);
router.put('/notifications', roleCheck('owner', 'manager', 'cashier', 'waiter'), updateNotificationPreferences);
router.get('/audit-logs', roleCheck('owner', 'manager'), getAuditLogs);

module.exports = router;
