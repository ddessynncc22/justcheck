const jwt = require('jsonwebtoken');
const config = require('../config/config');
const User = require('../models/User');
const Tenant = require('../models/Tenant');
const AuditLog = require('../models/AuditLog');

const generateToken = (id) => {
  return jwt.sign({ id }, config.jwtSecret, { expiresIn: config.jwtExpire });
};

exports.register = async (req, res) => {
  try {
    const { name, email, password, phone, cafeName, subdomain } = req.body;

    const existingTenant = await Tenant.findOne({ subdomain });
    if (existingTenant) {
      return res.status(400).json({ success: false, message: 'Subdomain already taken' });
    }

    const tenant = await Tenant.create({
      name: cafeName,
      subdomain,
      contactEmail: email,
      contactPhone: phone,
      status: 'trial',
      trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    });

    const user = await User.create({
      tenant: tenant._id,
      name,
      email,
      phone,
      password,
      role: 'owner',
    });

    await AuditLog.create({
      tenant: tenant._id,
      user: user._id,
      action: 'tenant.register',
      resource: 'Tenant',
      resourceId: tenant._id,
      details: { cafeName, email },
    });

    const token = generateToken(user._id);
    res.status(201).json({
      success: true,
      token,
      user: { id: user._id, name, email, role: 'owner', tenant: tenant._id },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password, subdomain } = req.body;
    const tenant = await Tenant.findOne({ subdomain });
    if (!tenant) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
    if (tenant.status === 'suspended') {
      return res.status(403).json({ success: false, message: 'Account suspended' });
    }

    const user = await User.findOne({ tenant: tenant._id, email }).populate('tenant');
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
    if (!user.isActive) {
      return res.status(401).json({ success: false, message: 'Account deactivated' });
    }

    user.lastLogin = new Date();
    await user.save();

    await AuditLog.create({
      tenant: tenant._id,
      user: user._id,
      action: 'user.login',
      resource: 'User',
      resourceId: user._id,
      details: { ip: req.ip },
    });

    const token = generateToken(user._id);
    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        tenant: user.tenant,
        permissions: user.permissions,
        twoFactorEnabled: user.twoFactorEnabled,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.superAdminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email, role: 'superadmin' });
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
    const token = generateToken(user._id);
    res.json({
      success: true,
      token,
      user: { id: user._id, name: user.name, email: user.email, role: 'superadmin' },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password').populate('tenant');
    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const { name, phone } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { name, phone, updatedAt: Date.now() },
      { new: true, runValidators: true }
    ).select('-password');
    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user.id);
    if (!(await user.matchPassword(currentPassword))) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect' });
    }
    user.password = newPassword;
    user.updatedAt = Date.now();
    await user.save();
    res.json({ success: true, message: 'Password updated' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.setupTwoFactor = async (req, res) => {
  try {
    const speakeasy = require('speakeasy');
    const qrcode = require('qrcode');
    const secret = speakeasy.generateSecret({ length: 20, name: `CafeSaaS (${req.user.email})` });
    const user = await User.findById(req.user.id);
    user.twoFactorSecret = secret.base32;
    await user.save();

    const qrCodeUrl = await qrcode.toDataURL(secret.otpauth_url);
    res.json({ success: true, data: { secret: secret.base32, qrCode: qrCodeUrl } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.verifyTwoFactor = async (req, res) => {
  try {
    const speakeasy = require('speakeasy');
    const { token } = req.body;
    const user = await User.findById(req.user.id);
    const verified = speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: 'base32',
      token,
    });
    if (verified) {
      user.twoFactorEnabled = true;
      await user.save();
      return res.json({ success: true, message: '2FA enabled' });
    }
    res.status(400).json({ success: false, message: 'Invalid token' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.disableTwoFactor = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    user.twoFactorEnabled = false;
    user.twoFactorSecret = undefined;
    await user.save();
    res.json({ success: true, message: '2FA disabled' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
