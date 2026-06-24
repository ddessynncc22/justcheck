const express = require('express');
const router = express.Router();
const { getStaff, createStaff, updateStaff, deleteStaff, clockInOut } = require('../controllers/staffController');
const { protect } = require('../middleware/auth');
const { tenantAccess } = require('../middleware/tenantAccess');
const { roleCheck } = require('../middleware/roleCheck');

router.use(protect, tenantAccess);

router.get('/', getStaff);
router.post('/', roleCheck('owner', 'manager'), createStaff);
router.put('/:id', roleCheck('owner', 'manager'), updateStaff);
router.delete('/:id', roleCheck('owner', 'manager'), deleteStaff);
router.post('/clock-in-out', clockInOut);

module.exports = router;
