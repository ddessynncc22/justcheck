const mongoose = require('mongoose');

const tenantSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  subdomain: { type: String, required: true, unique: true, lowercase: true, trim: true },
  logo: { type: String },
  address: {
    street: String,
    city: String,
    state: String,
    zip: String,
    country: { type: String, default: 'Nepal' },
  },
  vatNumber: { type: String },
  contactEmail: { type: String, required: true },
  contactPhone: { type: String },
  status: {
    type: String,
    enum: ['active', 'suspended', 'trial', 'expired', 'deleted'],
    default: 'trial',
  },
  plan: { type: mongoose.Schema.Types.ObjectId, ref: 'Plan' },
  subscription: { type: mongoose.Schema.Types.ObjectId, ref: 'Subscription' },
  trialEndsAt: { type: Date },
  locale: { type: String, default: 'en' },
  currency: { type: String, default: 'NPR' },
  timezone: { type: String, default: 'Asia/Kathmandu' },
  taxRate: { type: Number, default: 13 },
  receiptFooter: { type: String },
  printerConfig: {
    enabled: { type: Boolean, default: false },
    type: { type: String, enum: ['thermal', 'usb', 'network'], default: 'thermal' },
    ipAddress: String,
    port: Number,
  },
  features: {
    multiBranch: { type: Boolean, default: false },
    inventory: { type: Boolean, default: true },
    loyalty: { type: Boolean, default: false },
    promotions: { type: Boolean, default: true },
    apiAccess: { type: Boolean, default: false },
  },
  maxBranches: { type: Number, default: 1 },
  maxStaff: { type: Number, default: 5 },
  maxTables: { type: Number, default: 20 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

tenantSchema.index({ status: 1 });

module.exports = mongoose.model('Tenant', tenantSchema);
