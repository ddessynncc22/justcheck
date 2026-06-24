const { Ingredient, RecipeMapping, Supplier, PurchaseOrder, StockMovement } = require('../models/Inventory');
const AuditLog = require('../models/AuditLog');

exports.getIngredients = async (req, res) => {
  try {
    const { category, lowStock, branch, search } = req.query;
    const query = { tenant: req.tenantId };
    if (category) query.category = category;
    if (branch) query.branch = branch;
    if (lowStock === 'true') query.$expr = { $lte: ['$currentStock', '$minimumStock'] };
    if (search) query.name = { $regex: search, $options: 'i' };
    const ingredients = await Ingredient.find(query).sort({ name: 1 });
    res.json({ success: true, data: ingredients });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createIngredient = async (req, res) => {
  try {
    const data = { ...req.body, tenant: req.tenantId };
    const ingredient = await Ingredient.create(data);
    await AuditLog.create({
      tenant: req.tenantId, user: req.user.id, action: 'ingredient.create',
      resource: 'Ingredient', resourceId: ingredient._id,
    });
    res.status(201).json({ success: true, data: ingredient });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateIngredient = async (req, res) => {
  try {
    const ingredient = await Ingredient.findOneAndUpdate(
      { _id: req.params.id, tenant: req.tenantId },
      { ...req.body, updatedAt: Date.now() },
      { new: true, runValidators: true }
    );
    if (!ingredient) return res.status(404).json({ success: false, message: 'Ingredient not found' });
    res.json({ success: true, data: ingredient });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.adjustStock = async (req, res) => {
  try {
    const { quantity, type, notes } = req.body;
    const ingredient = await Ingredient.findOne({ _id: req.params.id, tenant: req.tenantId });
    if (!ingredient) return res.status(404).json({ success: false, message: 'Ingredient not found' });

    const previousStock = ingredient.currentStock;
    const changeAmount = type === 'in' ? quantity : -quantity;
    ingredient.currentStock = Math.max(0, ingredient.currentStock + changeAmount);
    ingredient.updatedAt = Date.now();
    await ingredient.save();

    await StockMovement.create({
      tenant: req.tenantId, ingredient: ingredient._id, type, quantity: changeAmount,
      previousStock, newStock: ingredient.currentStock, referenceType: 'manual',
      notes, performedBy: req.user.id,
    });

    res.json({ success: true, data: ingredient });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getRecipeMappings = async (req, res) => {
  try {
    const { menuItem } = req.query;
    const query = { tenant: req.tenantId };
    if (menuItem) query.menuItem = menuItem;
    const mappings = await RecipeMapping.find(query)
      .populate('menuItem', 'name')
      .populate('ingredient', 'name unit currentStock');
    res.json({ success: true, data: mappings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createRecipeMapping = async (req, res) => {
  try {
    const data = { ...req.body, tenant: req.tenantId };
    const mapping = await RecipeMapping.create(data);
    res.status(201).json({ success: true, data: mapping });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteRecipeMapping = async (req, res) => {
  try {
    await RecipeMapping.findOneAndDelete({ _id: req.params.id, tenant: req.tenantId });
    res.json({ success: true, message: 'Recipe mapping deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getSuppliers = async (req, res) => {
  try {
    const suppliers = await Supplier.find({ tenant: req.tenantId }).sort({ name: 1 });
    res.json({ success: true, data: suppliers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getPurchaseOrders = async (req, res) => {
  try {
    const { status } = req.query;
    const query = { tenant: req.tenantId };
    if (status) query.status = status;
    const orders = await PurchaseOrder.find(query)
      .populate('supplier', 'name')
      .populate('items.ingredient', 'name unit')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: orders });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createSupplier = async (req, res) => {
  try {
    const data = { ...req.body, tenant: req.tenantId };
    const supplier = await Supplier.create(data);
    res.status(201).json({ success: true, data: supplier });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createPurchaseOrder = async (req, res) => {
  try {
    const data = { ...req.body, tenant: req.tenantId };
    let totalAmount = 0;
    data.items.forEach(item => {
      item.totalCost = item.quantity * item.unitCost;
      totalAmount += item.totalCost;
    });
    data.totalAmount = totalAmount;
    const po = await PurchaseOrder.create(data);
    res.status(201).json({ success: true, data: po });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.receivePurchaseOrder = async (req, res) => {
  try {
    const po = await PurchaseOrder.findOne({ _id: req.params.id, tenant: req.tenantId });
    if (!po) return res.status(404).json({ success: false, message: 'Purchase order not found' });

    po.status = 'received';
    po.receivedAt = new Date();
    await po.save();

    for (const item of po.items) {
      const ingredient = await Ingredient.findById(item.ingredient);
      if (ingredient) {
        const prevStock = ingredient.currentStock;
        ingredient.currentStock += item.quantity;
        ingredient.updatedAt = Date.now();
        await ingredient.save();

        await StockMovement.create({
          tenant: req.tenantId, ingredient: ingredient._id, type: 'in',
          quantity: item.quantity, previousStock: prevStock, newStock: ingredient.currentStock,
          referenceType: 'purchase', referenceId: po._id, performedBy: req.user.id,
        });
      }
    }

    res.json({ success: true, data: po });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getStockMovements = async (req, res) => {
  try {
    const { ingredient, type, startDate, endDate, page = 1, limit = 50 } = req.query;
    const query = { tenant: req.tenantId };
    if (ingredient) query.ingredient = ingredient;
    if (type) query.type = type;
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }
    const movements = await StockMovement.find(query)
      .populate('ingredient', 'name unit')
      .populate('performedBy', 'name')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));
    const total = await StockMovement.countDocuments(query);
    res.json({ success: true, data: movements, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.logWastage = async (req, res) => {
  try {
    const { ingredient: ingredientId, quantity, notes } = req.body;
    const ingredient = await Ingredient.findOne({ _id: ingredientId, tenant: req.tenantId });
    if (!ingredient) return res.status(404).json({ success: false, message: 'Ingredient not found' });

    const previousStock = ingredient.currentStock;
    ingredient.currentStock = Math.max(0, ingredient.currentStock - quantity);
    ingredient.updatedAt = Date.now();
    await ingredient.save();

    await StockMovement.create({
      tenant: req.tenantId, ingredient: ingredient._id, type: 'wastage',
      quantity: -quantity, previousStock, newStock: ingredient.currentStock,
      referenceType: 'wastage', notes, performedBy: req.user.id,
    });

    res.json({ success: true, data: ingredient });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getLowStockAlerts = async (req, res) => {
  try {
    const ingredients = await Ingredient.find({
      tenant: req.tenantId,
      $expr: { $lte: ['$currentStock', '$minimumStock'] },
      isActive: true,
    }).sort({ currentStock: 1 });
    res.json({ success: true, data: ingredients, count: ingredients.length });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
