const express = require('express');
const router = express.Router();
const { createOrder, getOrders, getOrder, updateOrderStatus, addPayment, holdOrder, voidOrder, refundOrder, getTodayOrders, syncOfflineOrder, removeOrderItem, addOrderItem } = require('../controllers/orderController');
const { protect } = require('../middleware/auth');
const { tenantAccess } = require('../middleware/tenantAccess');
const { roleCheck } = require('../middleware/roleCheck');

router.use(protect, tenantAccess);

router.get('/today', roleCheck('owner', 'manager', 'cashier', 'waiter'), getTodayOrders);
router.post('/sync-offline', roleCheck('owner', 'manager', 'cashier', 'waiter'), syncOfflineOrder);
router.get('/', roleCheck('owner', 'manager', 'cashier', 'waiter'), getOrders);
router.post('/', roleCheck('owner', 'manager', 'cashier', 'waiter'), createOrder);
router.get('/:id', roleCheck('owner', 'manager', 'cashier', 'waiter'), getOrder);
router.put('/:id/status', roleCheck('owner', 'manager', 'cashier'), updateOrderStatus);
router.post('/:id/payments', roleCheck('owner', 'manager', 'cashier'), addPayment);
router.put('/:id/hold', roleCheck('owner', 'manager', 'cashier'), holdOrder);
router.put('/:id/void', roleCheck('owner', 'manager', 'cashier', 'waiter'), voidOrder);
router.put('/:id/items/:itemId', roleCheck('owner', 'manager', 'cashier', 'waiter'), removeOrderItem);
router.post('/:id/items', roleCheck('owner', 'manager', 'cashier', 'waiter'), addOrderItem);
router.put('/:id/refund', roleCheck('owner', 'manager', 'cashier'), refundOrder);

module.exports = router;
