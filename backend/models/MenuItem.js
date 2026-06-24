const mongoose = require('mongoose');

const modifierSchema = new mongoose.Schema({
  name: { type: String, required: true },
  nameNp: String,
  type: { type: String, enum: ['single', 'multiple'], default: 'single' },
  required: { type: Boolean, default: false },
  options: [{
    name: { type: String, required: true },
    nameNp: String,
    price: { type: Number, default: 0 },
    maxSelect: { type: Number, default: 1 },
  }],
});

const variantSchema = new mongoose.Schema({
  name: { type: String, required: true },
  nameNp: String,
  price: { type: Number, required: true },
  sku: String,
  isActive: { type: Boolean, default: true },
});

const menuItemSchema = new mongoose.Schema({
  tenant: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true },
  branch: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch' },
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
  name: { type: String, required: true, trim: true },
  nameNp: { type: String },
  description: { type: String },
  descriptionNp: String,
  images: [{ type: String }],
  price: { type: Number, required: true },
  variants: [variantSchema],
  modifiers: [modifierSchema],
  isActive: { type: Boolean, default: true },
  isCombo: { type: Boolean, default: false },
  comboItems: [{ type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem' }],
  comboPrice: { type: Number },
  preparationTime: { type: Number },
  taxExempt: { type: Boolean, default: false },
  sortOrder: { type: Number, default: 0 },
  tags: [{ type: String }],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

menuItemSchema.index({ tenant: 1, branch: 1, category: 1 });
menuItemSchema.index({ tenant: 1, isActive: 1 });
menuItemSchema.index({ name: 'text', nameNp: 'text' });

module.exports = mongoose.model('MenuItem', menuItemSchema);
