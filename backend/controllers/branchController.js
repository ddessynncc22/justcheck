const Branch = require('../models/Branch');
const AuditLog = require('../models/AuditLog');

exports.getBranches = async (req, res) => {
  try {
    const branches = await Branch.find({ tenant: req.tenantId })
      .populate('manager', 'name email')
      .sort({ name: 1 });
    res.json({ success: true, data: branches });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createBranch = async (req, res) => {
  try {
    const data = { ...req.body, tenant: req.tenantId };
    const branch = await Branch.create(data);
    await AuditLog.create({
      tenant: req.tenantId, user: req.user.id, action: 'branch.create',
      resource: 'Branch', resourceId: branch._id,
    });
    res.status(201).json({ success: true, data: branch });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateBranch = async (req, res) => {
  try {
    const branch = await Branch.findOneAndUpdate(
      { _id: req.params.id, tenant: req.tenantId },
      { ...req.body, updatedAt: Date.now() },
      { new: true, runValidators: true }
    );
    if (!branch) return res.status(404).json({ success: false, message: 'Branch not found' });
    res.json({ success: true, data: branch });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteBranch = async (req, res) => {
  try {
    await Branch.findOneAndDelete({ _id: req.params.id, tenant: req.tenantId });
    res.json({ success: true, message: 'Branch deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
