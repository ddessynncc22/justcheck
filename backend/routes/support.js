const express = require('express');
const router = express.Router();
const { getTickets, createTicket, getTicket, addMessage, updateTicketStatus } = require('../controllers/supportController');
const { protect } = require('../middleware/auth');
const { tenantAccess } = require('../middleware/tenantAccess');

router.get('/', protect, tenantAccess, getTickets);
router.post('/', protect, tenantAccess, createTicket);
router.get('/:id', protect, tenantAccess, getTicket);
router.post('/:id/messages', protect, tenantAccess, addMessage);
router.put('/:id/status', protect, updateTicketStatus);

module.exports = router;
