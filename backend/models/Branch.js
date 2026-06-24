const mongoose = require('mongoose');

const branchSchema = new mongoose.Schema({
  tenant: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true },
  name: { type: String, required: true, trim: true },
  address: {
    street: String,
    city: String,
    state: String,
    zip: String,
  },
  contactPhone: { type: String },
  contactEmail: { type: String },
  manager: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  isActive: { type: Boolean, default: true },
  hasOwnMenu: { type: Boolean, default: false },
  hasOwnInventory: { type: Boolean, default: false },
  openingHours: [{
    day: { type: String, enum: ['monday','tuesday','wednesday','thursday','friday','saturday','sunday'] },
    open: String,
    close: String,
    isClosed: { type: Boolean, default: false },
  }],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

branchSchema.index({ tenant: 1 });

module.exports = mongoose.model('Branch', branchSchema);
