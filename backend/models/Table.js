const mongoose = require('mongoose');

const tableSchema = new mongoose.Schema({
  tenant: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true },
  branch: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch' },
  number: { type: String, required: true },
  capacity: { type: Number, default: 4 },
  section: { type: String },
  status: {
    type: String,
    enum: ['available', 'occupied', 'reserved', 'cleaning', 'maintenance'],
    default: 'available',
  },
  currentOrder: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  qrCode: { type: String },
  isActive: { type: Boolean, default: true },
  sortOrder: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

tableSchema.index({ tenant: 1, branch: 1, number: 1 }, { unique: true });
tableSchema.index({ tenant: 1, status: 1 });

module.exports = mongoose.model('Table', tableSchema);
