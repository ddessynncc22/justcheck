const express = require('express');
const { createLead, getLeads, updateLeadStatus } = require('../controllers/leadController');
const { protect, superadminOnly } = require('../middleware/auth');

const router = express.Router();

router.post('/', createLead);
router.get('/', protect, superadminOnly, getLeads);
router.put('/:id/status', protect, superadminOnly, updateLeadStatus);

module.exports = router;
