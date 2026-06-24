const express = require('express');
const router = express.Router();
const { getIngredients, createIngredient, updateIngredient, adjustStock, getRecipeMappings, createRecipeMapping, deleteRecipeMapping, getSuppliers, createSupplier, getPurchaseOrders, createPurchaseOrder, receivePurchaseOrder, getStockMovements, logWastage, getLowStockAlerts } = require('../controllers/inventoryController');
const { protect } = require('../middleware/auth');
const { tenantAccess } = require('../middleware/tenantAccess');
const { roleCheck } = require('../middleware/roleCheck');

router.use(protect, tenantAccess);

router.get('/ingredients', roleCheck('owner', 'manager', 'cashier'), getIngredients);
router.post('/ingredients', roleCheck('owner', 'manager', 'cashier'), createIngredient);
router.put('/ingredients/:id', roleCheck('owner', 'manager', 'cashier'), updateIngredient);
router.put('/ingredients/:id/adjust-stock', roleCheck('owner', 'manager', 'cashier'), adjustStock);

router.get('/recipe-mappings', roleCheck('owner', 'manager', 'cashier'), getRecipeMappings);
router.post('/recipe-mappings', roleCheck('owner', 'manager', 'cashier'), createRecipeMapping);
router.delete('/recipe-mappings/:id', roleCheck('owner', 'manager', 'cashier'), deleteRecipeMapping);

router.get('/suppliers', roleCheck('owner', 'manager', 'cashier'), getSuppliers);
router.post('/suppliers', roleCheck('owner', 'manager', 'cashier'), createSupplier);

router.get('/purchase-orders', roleCheck('owner', 'manager', 'cashier'), getPurchaseOrders);
router.post('/purchase-orders', roleCheck('owner', 'manager', 'cashier'), createPurchaseOrder);
router.put('/purchase-orders/:id/receive', roleCheck('owner', 'manager', 'cashier'), receivePurchaseOrder);

router.get('/stock-movements', roleCheck('owner', 'manager', 'cashier'), getStockMovements);
router.get('/low-stock', roleCheck('owner', 'manager', 'cashier'), getLowStockAlerts);

router.post('/wastage', roleCheck('owner', 'manager', 'cashier'), logWastage);

module.exports = router;
