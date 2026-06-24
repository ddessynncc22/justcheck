const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  tenant: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true },
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  phone: { type: String },
  password: { type: String, required: true, minlength: 6 },
  role: {
    type: String,
    enum: ['superadmin', 'owner', 'manager', 'cashier', 'waiter'],
    default: 'waiter',
  },
  branch: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch' },
  permissions: [{
    module: { type: String },
    actions: [{ type: String, enum: ['create', 'read', 'update', 'delete'] }],
  }],
  twoFactorEnabled: { type: Boolean, default: false },
  twoFactorSecret: { type: String },
  isActive: { type: Boolean, default: true },
  lastLogin: { type: Date },
  clockedIn: { type: Boolean, default: false },
  clockInTime: { type: Date },
  shift: { type: String },
  salesTarget: { type: Number, default: 0 },
  commissionRate: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

userSchema.index({ tenant: 1, email: 1 }, { unique: true });
userSchema.index({ tenant: 1, role: 1 });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
