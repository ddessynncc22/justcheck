const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema({
  tenant: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true },
  branch: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch' },
  name: { type: String, required: true },
  phone: { type: String },
  email: { type: String },
  address: { type: String },
  totalVisits: { type: Number, default: 0 },
  totalSpent: { type: Number, default: 0 },
  loyaltyPoints: { type: Number, default: 0 },
  notes: { type: String },
  preferences: {
    favoriteItems: [{ type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem' }],
    notes: String,
  },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

customerSchema.index({ tenant: 1, phone: 1 });
customerSchema.index({ tenant: 1, email: 1 });

module.exports = mongoose.model('Customer', customerSchema);
