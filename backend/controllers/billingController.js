const Plan = require('../models/Plan');
const Subscription = require('../models/Subscription');
const Tenant = require('../models/Tenant');
const AuditLog = require('../models/AuditLog');
const stripeService = require('../utils/stripe');

exports.getPlans = async (req, res) => {
  try {
    const plans = await Plan.find({ isActive: true }).sort({ sortOrder: 1, price: 1 });
    res.json({ success: true, data: plans });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getPlan = async (req, res) => {
  try {
    const plan = await Plan.findById(req.params.id);
    if (!plan) return res.status(404).json({ success: false, message: 'Plan not found' });
    res.json({ success: true, data: plan });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Super admin plan management
exports.createPlan = async (req, res) => {
  try {
    const plan = await Plan.create(req.body);
    res.status(201).json({ success: true, data: plan });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updatePlan = async (req, res) => {
  try {
    const plan = await Plan.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!plan) return res.status(404).json({ success: false, message: 'Plan not found' });
    res.json({ success: true, data: plan });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deletePlan = async (req, res) => {
  try {
    await Plan.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ success: true, message: 'Plan deactivated' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getSubscription = async (req, res) => {
  try {
    const subscription = await Subscription.findOne({ tenant: req.tenantId }).populate('plan');
    if (!subscription) return res.status(404).json({ success: false, message: 'No subscription found' });
    res.json({ success: true, data: subscription });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.selectPlan = async (req, res) => {
  try {
    const { planId } = req.body;
    const plan = await Plan.findById(planId);
    if (!plan) return res.status(404).json({ success: false, message: 'Plan not found' });

    const tenant = await Tenant.findById(req.tenantId);
    let subscription = await Subscription.findOne({ tenant: req.tenantId });

    // Create/get Stripe customer
    const stripeCustomerId = await stripeService.getOrCreateCustomer(tenant, tenant.contactEmail);

    if (subscription) {
      subscription.plan = planId;
      subscription.status = 'active';
      subscription.stripeCustomerId = stripeCustomerId || subscription.stripeCustomerId;
      subscription.currentPeriodStart = new Date();
      subscription.currentPeriodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      subscription.updatedAt = Date.now();
      await subscription.save();
    } else {
      subscription = await Subscription.create({
        tenant: req.tenantId,
        plan: planId,
        status: 'active',
        stripeCustomerId,
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        trialStart: tenant.trialEndsAt ? new Date() : undefined,
        trialEnd: tenant.trialEndsAt,
      });
    }

    tenant.plan = planId;
    tenant.subscription = subscription._id;
    tenant.status = 'active';
    tenant.features = plan.features;
    tenant.maxBranches = plan.limits.maxBranches;
    tenant.maxStaff = plan.limits.maxStaff;
    tenant.maxTables = plan.limits.maxTables;
    await tenant.save();

    // Create Stripe checkout session if configured
    let checkoutUrl = null;
    if (stripeCustomerId) {
      const session = await stripeService.createCheckoutSession(stripeCustomerId, plan, tenant._id, tenant.subdomain);
      if (session) checkoutUrl = session.url;
    }

    await AuditLog.create({
      tenant: req.tenantId, user: req.user.id, action: 'subscription.plan_selected',
      resource: 'Subscription', resourceId: subscription._id, details: { plan: plan.name },
    });

    res.json({ success: true, data: subscription, checkoutUrl });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.cancelSubscription = async (req, res) => {
  try {
    const { reason } = req.body;
    const subscription = await Subscription.findOne({ tenant: req.tenantId });
    if (!subscription) return res.status(404).json({ success: false, message: 'No subscription found' });

    subscription.canceledAt = new Date();
    subscription.cancelAtPeriodEnd = true;
    subscription.status = 'canceled';
    await subscription.save();

    await AuditLog.create({
      tenant: req.tenantId, user: req.user.id, action: 'subscription.canceled',
      resource: 'Subscription', resourceId: subscription._id, details: { reason },
    });

    res.json({ success: true, data: subscription });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.generateInvoice = async (req, res) => {
  try {
    const subscription = await Subscription.findOne({ tenant: req.tenantId }).populate('plan');
    if (!subscription) return res.status(404).json({ success: false, message: 'No subscription found' });

    const invoiceCount = subscription.invoices.length + 1;
    const invoice = {
      invoiceNumber: `INV-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(invoiceCount).padStart(4, '0')}`,
      amount: subscription.plan.price,
      currency: 'NPR',
      status: 'unpaid',
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      createdAt: new Date(),
    };

    subscription.invoices.push(invoice);
    await subscription.save();

    res.status(201).json({ success: true, data: invoice });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getInvoices = async (req, res) => {
  try {
    const subscription = await Subscription.findOne({ tenant: req.tenantId });
    if (!subscription) return res.status(404).json({ success: false, message: 'No subscription found' });
    res.json({ success: true, data: subscription.invoices.sort((a, b) => a.createdAt - b.createdAt) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getAdminBillingStats = async (req, res) => {
  try {
    const totalSubscriptions = await Subscription.countDocuments();
    const activeSubscriptions = await Subscription.countDocuments({ status: 'active' });
    const trialing = await Subscription.countDocuments({ status: 'trialing' });
    const pastDue = await Subscription.countDocuments({ status: 'past_due' });
    const canceled = await Subscription.countDocuments({ status: 'canceled' });

    const subscriptions = await Subscription.find()
      .populate({ path: 'tenant', select: 'name subdomain status' })
      .populate({ path: 'plan', select: 'name price' })
      .sort({ createdAt: -1 }).limit(20);

    const totalRevenue = await Subscription.aggregate([
      { $match: { status: { $in: ['active', 'trialing'] } } },
      { $lookup: { from: 'plans', localField: 'plan', foreignField: '_id', as: 'plan' } },
      { $unwind: { path: '$plan', preserveNullAndEmptyArrays: true } },
      { $group: { _id: null, total: { $sum: '$plan.price' } } },
    ]);

    res.json({
      success: true,
      data: {
        totalSubscriptions, activeSubscriptions, trialing, pastDue, canceled,
        recentSubscriptions: subscriptions,
        estimatedMonthlyRevenue: totalRevenue[0]?.total || 0,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
