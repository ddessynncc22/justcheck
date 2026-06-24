const User = require('../models/User');
const AuditLog = require('../models/AuditLog');

exports.getStaff = async (req, res) => {
  try {
    const { role, branch, isActive } = req.query;
    const query = { tenant: req.tenantId, role: { $ne: 'superadmin' } };
    if (role) query.role = role;
    if (branch) query.branch = branch;
    if (isActive !== undefined) query.isActive = isActive === 'true';
    const staff = await User.find(query).select('-password -twoFactorSecret').sort({ name: 1 });
    res.json({ success: true, data: staff });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createStaff = async (req, res) => {
  try {
    const data = { ...req.body, tenant: req.tenantId };
    if (!data.branch) delete data.branch;
    const existing = await User.findOne({ tenant: req.tenantId, email: data.email });
    if (existing) return res.status(400).json({ success: false, message: 'Email already exists' });

    const staff = await User.create(data);
    const staffData = staff.toObject();
    delete staffData.password;
    delete staffData.twoFactorSecret;

    await AuditLog.create({
      tenant: req.tenantId, user: req.user.id, action: 'staff.create',
      resource: 'User', resourceId: staff._id, details: { email: data.email, role: data.role },
    });

    res.status(201).json({ success: true, data: staffData });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateStaff = async (req, res) => {
  try {
    const { name, email, phone, role, branch, permissions, isActive, salesTarget, commissionRate } = req.body;
    const updates = { updatedAt: Date.now() };
    if (name) updates.name = name;
    if (email) updates.email = email;
    if (phone) updates.phone = phone;
    if (role) updates.role = role;
    if (branch !== undefined) updates.branch = branch;
    if (permissions) updates.permissions = permissions;
    if (isActive !== undefined) updates.isActive = isActive;
    if (salesTarget !== undefined) updates.salesTarget = salesTarget;
    if (commissionRate !== undefined) updates.commissionRate = commissionRate;

    const staff = await User.findOneAndUpdate(
      { _id: req.params.id, tenant: req.tenantId },
      updates,
      { new: true, runValidators: true }
    ).select('-password -twoFactorSecret');
    if (!staff) return res.status(404).json({ success: false, message: 'Staff not found' });
    res.json({ success: true, data: staff });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteStaff = async (req, res) => {
  try {
    const staff = await User.findOneAndUpdate(
      { _id: req.params.id, tenant: req.tenantId },
      { isActive: false, updatedAt: Date.now() },
      { new: true }
    );
    if (!staff) return res.status(404).json({ success: false, message: 'Staff not found' });
    res.json({ success: true, message: 'Staff deactivated' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.clockInOut = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    user.clockedIn = !user.clockedIn;
    user.clockInTime = user.clockedIn ? new Date() : null;
    await user.save();
    res.json({ success: true, data: { clockedIn: user.clockedIn, clockInTime: user.clockInTime } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
