const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  menuItem: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem', required: true },
  name: { type: String, required: true },
  nameNp: String,
  quantity: { type: Number, required: true, min: 1 },
  unitPrice: { type: Number, required: true },
  totalPrice: { type: Number, required: true },
  variant: {
    name: String,
    price: Number,
  },
  modifiers: [{
    name: String,
    options: [{ name: String, price: Number }],
  }],
  notes: { type: String },
  status: {
    type: String,
    enum: ['pending', 'preparing', 'ready', 'served', 'cancelled'],
    default: 'pending',
  },
});

const paymentSchema = new mongoose.Schema({
  method: {
    type: String,
    enum: ['cash', 'card', 'esewa', 'khalti', 'bank_transfer', 'mobile_banking', 'other'],
    required: true,
  },
  amount: { type: Number, required: true },
  referenceNumber: { type: String },
  status: { type: String, enum: ['pending', 'completed', 'failed', 'refunded'], default: 'pending' },
  paidAt: { type: Date },
});

const orderSchema = new mongoose.Schema({
  tenant: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true },
  branch: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch' },
  orderNumber: { type: String, required: true },
  type: {
    type: String,
    enum: ['dine-in', 'takeaway', 'delivery', 'online'],
    required: true,
  },
  table: { type: mongoose.Schema.Types.ObjectId, ref: 'Table' },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer' },
  customerName: { type: String },
  customerPhone: { type: String },
  items: [orderItemSchema],
  subtotal: { type: Number, required: true },
  taxAmount: { type: Number, default: 0 },
  taxRate: { type: Number, default: 13 },
  discountAmount: { type: Number, default: 0 },
  discountType: { type: String, enum: ['flat', 'percentage', 'coupon'], default: 'flat' },
  couponCode: { type: String },
  serviceCharge: { type: Number, default: 0 },
  totalAmount: { type: Number, required: true },
  payments: [paymentSchema],
  paidAmount: { type: Number, default: 0 },
  changeAmount: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'preparing', 'ready', 'served', 'completed', 'cancelled', 'refunded', 'hold'],
    default: 'pending',
  },
  servedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  preparedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  kotPrinted: { type: Boolean, default: false },
  receiptPrinted: { type: Boolean, default: false },
  notes: { type: String },
  voidReason: { type: String },
  refundReason: { type: String },
  isOfflineOrder: { type: Boolean, default: false },
  offlineId: { type: String },
  deliveryAddress: {
    street: String,
    city: String,
    instructions: String,
  },
  deliveryCharge: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

orderSchema.index({ tenant: 1, branch: 1, createdAt: -1 });
orderSchema.index({ tenant: 1, orderNumber: 1 }, { unique: true });
orderSchema.index({ tenant: 1, status: 1 });
orderSchema.index({ tenant: 1, 'customer.phone': 1 });

module.exports = mongoose.model('Order', orderSchema);
