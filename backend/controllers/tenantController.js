const Tenant = require('../models/Tenant');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');

exports.getTenants = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const query = {};
    if (status) query.status = status;
    const tenants = await Tenant.find(query)
      .populate('plan', 'name price')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));
    const total = await Tenant.countDocuments(query);
    res.json({ success: true, data: tenants, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getTenant = async (req, res) => {
  try {
    const tenant = await Tenant.findById(req.params.id)
      .populate('plan')
      .populate('subscription');
    if (!tenant) return res.status(404).json({ success: false, message: 'Tenant not found' });
    res.json({ success: true, data: tenant });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getMyTenant = async (req, res) => {
  try {
    const tenant = await Tenant.findById(req.tenantId)
      .populate('plan')
      .populate('subscription');
    if (!tenant) return res.status(404).json({ success: false, message: 'Tenant not found' });
    res.json({ success: true, data: tenant });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateTenant = async (req, res) => {
  try {
    const allowedFields = ['name', 'logo', 'address', 'vatNumber', 'contactEmail', 'contactPhone',
      'locale', 'currency', 'timezone', 'taxRate', 'receiptFooter', 'printerConfig'];
    const updates = {};
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });
    updates.updatedAt = Date.now();
    const tenant = await Tenant.findByIdAndUpdate(req.tenantId, updates, { new: true, runValidators: true });
    await AuditLog.create({
      tenant: req.tenantId, user: req.user.id, action: 'tenant.update',
      resource: 'Tenant', resourceId: tenant._id, details: updates,
    });
    res.json({ success: true, data: tenant });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.suspendTenant = async (req, res) => {
  try {
    const tenant = await Tenant.findByIdAndUpdate(
      req.params.id,
      { status: 'suspended', updatedAt: Date.now() },
      { new: true }
    );
    res.json({ success: true, data: tenant });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.activateTenant = async (req, res) => {
  try {
    const tenant = await Tenant.findByIdAndUpdate(
      req.params.id,
      { status: 'active', updatedAt: Date.now() },
      { new: true }
    );
    res.json({ success: true, data: tenant });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.adminUpdateTenant = async (req, res) => {
  try {
    const allowedFields = ['name', 'subdomain', 'plan', 'status', 'contactEmail', 'contactPhone',
      'address', 'vatNumber', 'locale', 'currency', 'timezone', 'taxRate', 'receiptFooter',
      'printerConfig', 'features', 'maxBranches', 'maxStaff', 'maxTables'];
    const updates = {};
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });
    updates.updatedAt = Date.now();
    const tenant = await Tenant.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    if (!tenant) return res.status(404).json({ success: false, message: 'Tenant not found' });
    await AuditLog.create({
      tenant: req.params.id, user: req.user.id, action: 'tenant.admin_update',
      resource: 'Tenant', resourceId: tenant._id, details: updates,
    });
    res.json({ success: true, data: tenant });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteTenant = async (req, res) => {
  try {
    const tenant = await Tenant.findByIdAndUpdate(
      req.params.id,
      { status: 'deleted', updatedAt: Date.now() },
      { new: true }
    );
    await User.updateMany({ tenant: req.params.id }, { isActive: false });
    res.json({ success: true, message: 'Tenant deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getTenantAnalytics = async (req, res) => {
  try {
    const Tenant = require('../models/Tenant');
    const totalTenants = await Tenant.countDocuments();
    const activeTenants = await Tenant.countDocuments({ status: 'active' });
    const trialTenants = await Tenant.countDocuments({ status: 'trial' });
    const suspendedTenants = await Tenant.countDocuments({ status: 'suspended' });
    const recentTenants = await Tenant.find().sort({ createdAt: -1 }).limit(5).select('name subdomain status createdAt');
    res.json({
      success: true,
      data: { totalTenants, activeTenants, trialTenants, suspendedTenants, recentTenants },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.checkSubdomain = async (req, res) => {
  try {
    const { subdomain } = req.params;
    const existing = await Tenant.findOne({ subdomain: subdomain.toLowerCase() });
    res.json({ success: true, available: !existing });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createTenantByAdmin = async (req, res) => {
  try {
    const { cafeName, subdomain, ownerName, ownerEmail, ownerPhone, ownerPassword, planId } = req.body;

    const existingTenant = await Tenant.findOne({ subdomain: subdomain.toLowerCase() });
    if (existingTenant) {
      return res.status(400).json({ success: false, message: 'Subdomain already taken' });
    }

    const existingUser = await User.findOne({ email: ownerEmail, role: { $ne: 'superadmin' } });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Email already in use' });
    }

    const tenant = await Tenant.create({
      name: cafeName,
      subdomain: subdomain.toLowerCase(),
      contactEmail: ownerEmail,
      contactPhone: ownerPhone,
      status: 'active',
      plan: planId || undefined,
    });

    const user = await User.create({
      tenant: tenant._id,
      name: ownerName,
      email: ownerEmail,
      phone: ownerPhone,
      password: ownerPassword,
      role: 'owner',
    });

    await AuditLog.create({
      tenant: tenant._id,
      user: req.user.id,
      action: 'tenant.admin_create',
      resource: 'Tenant',
      resourceId: tenant._id,
      details: { cafeName, ownerEmail },
    });

    res.status(201).json({
      success: true,
      data: {
        tenant: { _id: tenant._id, name: tenant.name, subdomain: tenant.subdomain, status: tenant.status },
        owner: { _id: user._id, name: user.name, email: user.email, role: user.role },
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
