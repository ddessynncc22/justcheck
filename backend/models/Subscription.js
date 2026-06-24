const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema({
  tenant: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true },
  plan: { type: mongoose.Schema.Types.ObjectId, ref: 'Plan', required: true },
  status: {
    type: String,
    enum: ['active', 'trialing', 'past_due', 'canceled', 'unpaid', 'expired'],
    default: 'trialing',
  },
  stripeSubscriptionId: { type: String },
  stripeCustomerId: { type: String },
  currentPeriodStart: { type: Date },
  currentPeriodEnd: { type: Date },
  trialStart: { type: Date },
  trialEnd: { type: Date },
  canceledAt: { type: Date },
  cancelAtPeriodEnd: { type: Boolean, default: false },
  paymentMethod: { type: String },
  autoRenew: { type: Boolean, default: true },
  invoices: [{
    invoiceNumber: { type: String },
    amount: { type: Number },
    currency: { type: String, default: 'NPR' },
    status: { type: String, enum: ['paid', 'unpaid', 'overdue', 'void'], default: 'unpaid' },
    dueDate: { type: Date },
    paidAt: { type: Date },
    stripeInvoiceId: { type: String },
    pdfUrl: { type: String },
    createdAt: { type: Date, default: Date.now },
  }],
  failedPaymentAttempts: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

subscriptionSchema.index({ tenant: 1 });
subscriptionSchema.index({ status: 1 });

module.exports = mongoose.model('Subscription', subscriptionSchema);
