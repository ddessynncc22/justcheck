const tenantAccess = (req, res, next) => {
  if (req.user.role === 'superadmin') {
    if (req.params.tenantId) {
      req.tenantId = req.params.tenantId;
    }
    return next();
  }

  const tenantId = req.user.tenant?._id || req.user.tenant;
  if (!tenantId) {
    return res.status(403).json({ success: false, message: 'No tenant associated' });
  }

  if (req.user.tenant.status === 'suspended') {
    return res.status(403).json({ success: false, message: 'Tenant account suspended' });
  }

  if (req.user.tenant.status === 'expired') {
    return res.status(403).json({ success: false, message: 'Subscription expired' });
  }

  req.tenantId = tenantId;
  next();
};

const branchAccess = (req, res, next) => {
  if (req.user.role === 'superadmin') return next();
  if (req.params.branchId && req.user.branch && req.params.branchId !== req.user.branch.toString()) {
    return res.status(403).json({ success: false, message: 'Branch access denied' });
  }
  next();
};

module.exports = { tenantAccess, branchAccess };
