const roleCheck = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: `Role ${req.user.role} not authorized for this action` });
    }
    next();
  };
};

const permissionCheck = (module, action) => {
  return (req, res, next) => {
    if (req.user.role === 'superadmin' || req.user.role === 'owner') return next();
    if (req.user.role === 'manager') {
      const permission = req.user.permissions.find(p => p.module === module);
      if (permission && permission.actions.includes(action)) return next();
    }
    return res.status(403).json({ success: false, message: 'Insufficient permissions' });
  };
};

module.exports = { roleCheck, permissionCheck };
