const express = require('express');
const router = express.Router();
const { getCustomers, getCustomer, createCustomer, updateCustomer, addLoyaltyPoints } = require('../controllers/customerController');
const { protect } = require('../middleware/auth');
const { tenantAccess } = require('../middleware/tenantAccess');
const { roleCheck } = require('../middleware/roleCheck');

router.use(protect, tenantAccess);

router.get('/', roleCheck('owner', 'manager', 'cashier'), getCustomers);
router.post('/', roleCheck('owner', 'manager', 'cashier'), createCustomer);
router.get('/:id', roleCheck('owner', 'manager', 'cashier'), getCustomer);
router.put('/:id', roleCheck('owner', 'manager', 'cashier'), updateCustomer);
router.post('/:id/loyalty', roleCheck('owner', 'manager', 'cashier'), addLoyaltyPoints);

module.exports = router;
