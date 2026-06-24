const Tenant = require('../models/Tenant');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');

exports.getSettings = async (req, res) => {
  try {
    const tenant = await Tenant.findById(req.tenantId).select('name logo address vatNumber contactEmail contactPhone locale currency timezone taxRate receiptFooter printerConfig features');
    res.json({ success: true, data: tenant });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateSettings = async (req, res) => {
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
      tenant: req.tenantId, user: req.user.id, action: 'settings.update',
      resource: 'Tenant', resourceId: req.tenantId, details: Object.keys(updates),
    });
    res.json({ success: true, data: tenant });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getPrivacySettings = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('twoFactorEnabled');
    res.json({ success: true, data: { twoFactorEnabled: user.twoFactorEnabled } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getNotificationPreferences = async (req, res) => {
  try {
    const tenant = await Tenant.findById(req.tenantId).select('notificationPreferences');
    res.json({ success: true, data: tenant.notificationPreferences || {} });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateNotificationPreferences = async (req, res) => {
  try {
    const tenant = await Tenant.findByIdAndUpdate(
      req.tenantId,
      { notificationPreferences: req.body, updatedAt: Date.now() },
      { new: true }
    );
    res.json({ success: true, data: tenant.notificationPreferences });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getAuditLogs = async (req, res) => {
  try {
    const { action, resource, page = 1, limit = 50 } = req.query;
    const query = { tenant: req.tenantId };
    if (action) query.action = action;
    if (resource) query.resource = resource;

    const logs = await AuditLog.find(query)
      .populate('user', 'name email role')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));
    const total = await AuditLog.countDocuments(query);
    res.json({ success: true, data: logs, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
