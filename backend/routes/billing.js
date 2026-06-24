const express = require('express');
const router = express.Router();
const { getPlans, getPlan, createPlan, updatePlan, deletePlan, getSubscription, selectPlan, cancelSubscription, generateInvoice, getInvoices, getAdminBillingStats } = require('../controllers/billingController');
const { protect, superadminOnly } = require('../middleware/auth');
const { tenantAccess } = require('../middleware/tenantAccess');
const { roleCheck } = require('../middleware/roleCheck');

router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  try {
    const event = await require('../utils/stripe').handleWebhook(req.body, sig);
    if (event?.type === 'checkout.session.completed') {
      const session = event.data.object;
      const Subscription = require('../models/Subscription');
      await Subscription.findOneAndUpdate(
        { stripeCustomerId: session.customer },
        { stripeSubscriptionId: session.subscription, status: 'active', updatedAt: Date.now() }
      );
    }
    res.json({ received: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/admin/stats', protect, superadminOnly, getAdminBillingStats);
router.get('/plans', getPlans);
router.get('/plans/:id', getPlan);
router.post('/plans', protect, superadminOnly, createPlan);
router.put('/plans/:id', protect, superadminOnly, updatePlan);
router.delete('/plans/:id', protect, superadminOnly, deletePlan);

router.get('/subscription', protect, roleCheck('owner'), tenantAccess, getSubscription);
router.post('/select-plan', protect, roleCheck('owner'), tenantAccess, selectPlan);
router.post('/cancel', protect, roleCheck('owner'), tenantAccess, cancelSubscription);
router.post('/invoices', protect, roleCheck('owner'), tenantAccess, generateInvoice);
router.get('/invoices', protect, roleCheck('owner'), tenantAccess, getInvoices);

module.exports = router;
