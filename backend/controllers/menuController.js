const Category = require('../models/Category');
const MenuItem = require('../models/MenuItem');
const AuditLog = require('../models/AuditLog');

// Categories
exports.getCategories = async (req, res) => {
  try {
    const { branch } = req.query;
    const query = { tenant: req.tenantId };
    if (branch) query.branch = branch;
    const categories = await Category.find(query).sort({ sortOrder: 1, name: 1 });
    res.json({ success: true, data: categories });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createCategory = async (req, res) => {
  try {
    const data = { ...req.body, tenant: req.tenantId };
    const category = await Category.create(data);
    await AuditLog.create({
      tenant: req.tenantId, user: req.user.id, action: 'category.create',
      resource: 'Category', resourceId: category._id,
    });
    res.status(201).json({ success: true, data: category });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateCategory = async (req, res) => {
  try {
    const category = await Category.findOneAndUpdate(
      { _id: req.params.id, tenant: req.tenantId },
      { ...req.body, updatedAt: Date.now() },
      { new: true, runValidators: true }
    );
    if (!category) return res.status(404).json({ success: false, message: 'Category not found' });
    res.json({ success: true, data: category });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteCategory = async (req, res) => {
  try {
    const category = await Category.findOneAndDelete({ _id: req.params.id, tenant: req.tenantId });
    if (!category) return res.status(404).json({ success: false, message: 'Category not found' });
    await MenuItem.updateMany({ category: req.params.id }, { isActive: false });
    res.json({ success: true, message: 'Category deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Menu Items
exports.getMenuItems = async (req, res) => {
  try {
    const { category, branch, isActive, search, page = 1, limit = 50 } = req.query;
    const query = { tenant: req.tenantId };
    if (category) query.category = category;
    if (branch) query.branch = branch;
    if (isActive !== undefined) query.isActive = isActive === 'true';
    if (search) {
      query.$text = { $search: search };
    }
    const items = await MenuItem.find(query)
      .populate('category', 'name')
      .sort({ sortOrder: 1, name: 1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));
    const total = await MenuItem.countDocuments(query);
    res.json({ success: true, data: items, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createMenuItem = async (req, res) => {
  try {
    const data = { ...req.body, tenant: req.tenantId };
    const item = await MenuItem.create(data);
    await AuditLog.create({
      tenant: req.tenantId, user: req.user.id, action: 'menuitem.create',
      resource: 'MenuItem', resourceId: item._id,
    });
    res.status(201).json({ success: true, data: item });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateMenuItem = async (req, res) => {
  try {
    const item = await MenuItem.findOneAndUpdate(
      { _id: req.params.id, tenant: req.tenantId },
      { ...req.body, updatedAt: Date.now() },
      { new: true, runValidators: true }
    );
    if (!item) return res.status(404).json({ success: false, message: 'Menu item not found' });
    res.json({ success: true, data: item });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteMenuItem = async (req, res) => {
  try {
    const item = await MenuItem.findOneAndDelete({ _id: req.params.id, tenant: req.tenantId });
    if (!item) return res.status(404).json({ success: false, message: 'Menu item not found' });
    res.json({ success: true, message: 'Menu item deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.toggleItemAvailability = async (req, res) => {
  try {
    const item = await MenuItem.findOne({ _id: req.params.id, tenant: req.tenantId });
    if (!item) return res.status(404).json({ success: false, message: 'Menu item not found' });
    item.isActive = !item.isActive;
    item.updatedAt = Date.now();
    await item.save();
    res.json({ success: true, data: item });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.bulkUpdateMenuItems = async (req, res) => {
  try {
    const { items } = req.body;
    const operations = items.map(item => ({
      updateOne: {
        filter: { _id: item.id, tenant: req.tenantId },
        update: { $set: { ...item, updatedAt: Date.now() } },
      },
    }));
    await MenuItem.bulkWrite(operations);
    res.json({ success: true, message: `${items.length} items updated` });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
