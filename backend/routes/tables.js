const express = require('express');
const router = express.Router();
const { getTables, createTable, updateTable, deleteTable, bulkCreateTables, bulkDeleteTables, mergeTables, transferTable } = require('../controllers/tableController');
const { protect } = require('../middleware/auth');
const { tenantAccess } = require('../middleware/tenantAccess');
const { roleCheck } = require('../middleware/roleCheck');

router.use(protect, tenantAccess);

router.get('/', roleCheck('owner', 'manager', 'cashier', 'waiter'), getTables);
router.post('/', roleCheck('owner', 'manager'), createTable);
router.post('/bulk', roleCheck('owner', 'manager'), bulkCreateTables);
router.post('/bulk-delete', roleCheck('owner', 'manager'), bulkDeleteTables);
router.post('/merge', roleCheck('owner', 'manager'), mergeTables);
router.post('/transfer', roleCheck('owner', 'manager', 'waiter'), transferTable);
router.put('/:id', roleCheck('owner', 'manager'), updateTable);
router.delete('/:id', roleCheck('owner', 'manager'), deleteTable);

module.exports = router;
