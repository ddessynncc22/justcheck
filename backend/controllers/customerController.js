const Customer = require('../models/Customer');
const AuditLog = require('../models/AuditLog');

exports.getCustomers = async (req, res) => {
  try {
    const { search, page = 1, limit = 50 } = req.query;
    const query = { tenant: req.tenantId };
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }
    const customers = await Customer.find(query).sort({ createdAt: -1 })
      .skip((page - 1) * limit).limit(Number(limit));
    const total = await Customer.countDocuments(query);
    res.json({ success: true, data: customers, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getCustomer = async (req, res) => {
  try {
    const customer = await Customer.findOne({ _id: req.params.id, tenant: req.tenantId });
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });
    const Order = require('../models/Order');
    const orders = await Order.find({ tenant: req.tenantId, customerPhone: customer.phone })
      .sort({ createdAt: -1 }).limit(20);
    res.json({ success: true, data: { ...customer.toObject(), recentOrders: orders } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createCustomer = async (req, res) => {
  try {
    const data = { ...req.body, tenant: req.tenantId };
    const customer = await Customer.create(data);
    res.status(201).json({ success: true, data: customer });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateCustomer = async (req, res) => {
  try {
    const customer = await Customer.findOneAndUpdate(
      { _id: req.params.id, tenant: req.tenantId },
      { ...req.body, updatedAt: Date.now() },
      { new: true, runValidators: true }
    );
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });
    res.json({ success: true, data: customer });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.addLoyaltyPoints = async (req, res) => {
  try {
    const { points } = req.body;
    const customer = await Customer.findOneAndUpdate(
      { _id: req.params.id, tenant: req.tenantId },
      { $inc: { loyaltyPoints: points }, updatedAt: Date.now() },
      { new: true }
    );
    res.json({ success: true, data: customer });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
