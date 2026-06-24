const express = require('express');
const router = express.Router();
const { getSalesReport, getTopSellingItems, getProfitReport, getStaffPerformance, getVatReport, getInventoryReport, getDashboardSummary } = require('../controllers/reportController');
const { protect } = require('../middleware/auth');
const { tenantAccess } = require('../middleware/tenantAccess');
const { roleCheck } = require('../middleware/roleCheck');

router.use(protect, tenantAccess);

router.get('/dashboard', getDashboardSummary);
router.get('/sales', roleCheck('owner', 'manager', 'cashier'), getSalesReport);
router.get('/top-items', roleCheck('owner', 'manager', 'cashier'), getTopSellingItems);
router.get('/profit', roleCheck('owner', 'manager', 'cashier'), getProfitReport);
router.get('/staff-performance', roleCheck('owner', 'manager', 'cashier'), getStaffPerformance);
router.get('/vat', roleCheck('owner', 'manager', 'cashier'), getVatReport);
router.get('/inventory', roleCheck('owner', 'manager', 'cashier'), getInventoryReport);

module.exports = router;
