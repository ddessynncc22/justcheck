const express = require('express');
const router = express.Router();
const { getBranches, createBranch, updateBranch, deleteBranch } = require('../controllers/branchController');
const { protect } = require('../middleware/auth');
const { tenantAccess } = require('../middleware/tenantAccess');
const { roleCheck } = require('../middleware/roleCheck');

router.use(protect, tenantAccess);

router.get('/', roleCheck('owner', 'manager', 'cashier', 'waiter'), getBranches);
router.post('/', roleCheck('owner'), createBranch);
router.put('/:id', roleCheck('owner'), updateBranch);
router.delete('/:id', roleCheck('owner'), deleteBranch);

module.exports = router;
