const mongoose = require('mongoose');

const planSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String },
  price: { type: Number, required: true },
  currency: { type: String, default: 'NPR' },
  interval: { type: String, enum: ['monthly', 'yearly'], default: 'monthly' },
  features: {
    multiBranch: { type: Boolean, default: false },
    inventory: { type: Boolean, default: true },
    loyalty: { type: Boolean, default: false },
    promotions: { type: Boolean, default: true },
    apiAccess: { type: Boolean, default: false },
    customReceipt: { type: Boolean, default: false },
    advancedReports: { type: Boolean, default: false },
  },
  limits: {
    maxBranches: { type: Number, default: 1 },
    maxStaff: { type: Number, default: 5 },
    maxTables: { type: Number, default: 20 },
    maxMenuItems: { type: Number, default: 100 },
    storageGB: { type: Number, default: 1 },
  },
  isActive: { type: Boolean, default: true },
  stripePriceId: { type: String },
  sortOrder: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Plan', planSchema);
