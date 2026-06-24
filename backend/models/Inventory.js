const mongoose = require('mongoose');

const ingredientSchema = new mongoose.Schema({
  tenant: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true },
  branch: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch' },
  name: { type: String, required: true },
  category: { type: String, enum: ['produce', 'dairy', 'meat', 'dry', 'beverage', 'other'], default: 'other' },
  unit: { type: String, required: true, enum: ['kg', 'g', 'l', 'ml', 'pcs', 'dozen', 'pack', 'bottle'] },
  currentStock: { type: Number, default: 0, min: 0 },
  minimumStock: { type: Number, default: 0 },
  unitCost: { type: Number, default: 0 },
  supplier: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier' },
  sku: { type: String },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

const recipeMappingSchema = new mongoose.Schema({
  tenant: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true },
  menuItem: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem', required: true },
  ingredient: { type: mongoose.Schema.Types.ObjectId, ref: 'Ingredient', required: true },
  quantity: { type: Number, required: true },
  unit: { type: String, required: true },
  wastePercent: { type: Number, default: 0 },
});

const supplierSchema = new mongoose.Schema({
  tenant: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true },
  name: { type: String, required: true },
  contactPerson: { type: String },
  phone: { type: String },
  email: { type: String },
  address: { type: String },
  paymentTerms: { type: String },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
});

const purchaseOrderSchema = new mongoose.Schema({
  tenant: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true },
  supplier: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', required: true },
  items: [{
    ingredient: { type: mongoose.Schema.Types.ObjectId, ref: 'Ingredient' },
    name: String,
    quantity: Number,
    unit: String,
    unitCost: Number,
    totalCost: Number,
  }],
  totalAmount: { type: Number },
  status: { type: String, enum: ['draft', 'ordered', 'received', 'cancelled'], default: 'draft' },
  orderedAt: { type: Date },
  receivedAt: { type: Date },
  notes: { type: String },
  createdAt: { type: Date, default: Date.now },
});

const stockMovementSchema = new mongoose.Schema({
  tenant: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true },
  ingredient: { type: mongoose.Schema.Types.ObjectId, ref: 'Ingredient', required: true },
  type: { type: String, enum: ['in', 'out', 'adjustment', 'wastage', 'sale'], required: true },
  quantity: { type: Number, required: true },
  previousStock: Number,
  newStock: Number,
  referenceType: { type: String, enum: ['purchase', 'order', 'manual', 'wastage'] },
  referenceId: { type: mongoose.Schema.Types.ObjectId },
  notes: { type: String },
  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdAt: { type: Date, default: Date.now },
});

module.exports = {
  Ingredient: mongoose.model('Ingredient', ingredientSchema),
  RecipeMapping: mongoose.model('RecipeMapping', recipeMappingSchema),
  Supplier: mongoose.model('Supplier', supplierSchema),
  PurchaseOrder: mongoose.model('PurchaseOrder', purchaseOrderSchema),
  StockMovement: mongoose.model('StockMovement', stockMovementSchema),
};
