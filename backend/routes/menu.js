const express = require('express');
const router = express.Router();
const { getCategories, createCategory, updateCategory, deleteCategory, getMenuItems, createMenuItem, updateMenuItem, deleteMenuItem, toggleItemAvailability, bulkUpdateMenuItems } = require('../controllers/menuController');
const { protect } = require('../middleware/auth');
const { tenantAccess } = require('../middleware/tenantAccess');
const { roleCheck } = require('../middleware/roleCheck');

router.use(protect, tenantAccess);

router.get('/categories', getCategories);
router.post('/categories', roleCheck('owner', 'manager'), createCategory);
router.put('/categories/:id', roleCheck('owner', 'manager'), updateCategory);
router.delete('/categories/:id', roleCheck('owner', 'manager'), deleteCategory);

router.get('/items', getMenuItems);
router.post('/items', roleCheck('owner', 'manager'), createMenuItem);
router.put('/items/:id', roleCheck('owner', 'manager'), updateMenuItem);
router.delete('/items/:id', roleCheck('owner', 'manager'), deleteMenuItem);
router.put('/items/:id/toggle', roleCheck('owner', 'manager', 'cashier'), toggleItemAvailability);
router.post('/items/bulk-update', roleCheck('owner', 'manager'), bulkUpdateMenuItems);

module.exports = router;
