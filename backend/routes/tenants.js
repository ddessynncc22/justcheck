const express = require('express');
const router = express.Router();
const { getTenants, getTenant, getMyTenant, updateTenant, adminUpdateTenant, suspendTenant, activateTenant, deleteTenant, getTenantAnalytics, checkSubdomain, createTenantByAdmin } = require('../controllers/tenantController');
const { protect, superadminOnly } = require('../middleware/auth');
const { tenantAccess } = require('../middleware/tenantAccess');

router.get('/check-subdomain/:subdomain', checkSubdomain);
router.get('/analytics', protect, superadminOnly, getTenantAnalytics);
router.get('/', protect, superadminOnly, getTenants);
router.post('/', protect, superadminOnly, createTenantByAdmin);
router.get('/my-tenant', protect, tenantAccess, getMyTenant);
router.put('/my-tenant', protect, tenantAccess, updateTenant);
router.get('/:id', protect, superadminOnly, getTenant);
router.put('/:id', protect, superadminOnly, adminUpdateTenant);
router.put('/:id/suspend', protect, superadminOnly, suspendTenant);
router.put('/:id/activate', protect, superadminOnly, activateTenant);
router.delete('/:id', protect, superadminOnly, deleteTenant);

module.exports = router;
