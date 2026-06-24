const Order = require('../models/Order');
const Table = require('../models/Table');
const Customer = require('../models/Customer');
const AuditLog = require('../models/AuditLog');
const { StockMovement } = require('../models/Inventory');

const generateOrderNumber = async (tenantId) => {
  const count = await Order.countDocuments({ tenant: tenantId });
  const date = new Date();
  const dateStr = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
  return `ORD-${dateStr}-${String(count + 1).padStart(5, '0')}`;
};

exports.createOrder = async (req, res) => {
  try {
    const orderData = { ...req.body, tenant: req.tenantId };
    orderData.orderNumber = await generateOrderNumber(req.tenantId);

    let subtotal = 0;
    orderData.items.forEach(item => {
      item.totalPrice = item.quantity * item.unitPrice;
      if (item.modifiers) {
        item.modifiers.forEach(mod => {
          if (mod.options) {
            mod.options.forEach(opt => { item.totalPrice += opt.price * item.quantity; });
          }
        });
      }
      subtotal += item.totalPrice;
    });
    orderData.subtotal = subtotal;

    const taxAmount = orderData.taxExempt ? 0 : subtotal * (orderData.taxRate != null ? orderData.taxRate : 13) / 100;
    orderData.taxAmount = taxAmount;

    const discountAmount = orderData.discountType === 'percentage'
      ? subtotal * (orderData.discountAmount || 0) / 100
      : (orderData.discountAmount || 0);
    orderData.discountAmount = discountAmount;

    const total = subtotal + taxAmount - discountAmount + (orderData.serviceCharge || 0) + (orderData.deliveryCharge || 0);
    orderData.totalAmount = Math.max(0, total);

    const order = await Order.create(orderData);

    if (req.user.role === 'waiter') {
      const autoProcessDelay = 2 * 60 * 1000;
      setTimeout(async () => {
        try {
          const current = await Order.findById(order._id);
          if (current && current.status === 'pending') {
            current.status = 'confirmed';
            current.updatedAt = Date.now();
            await current.save();
          }
        } catch (err) {
          console.error(`Auto-process failed for order ${order._id}:`, err.message);
        }
      }, autoProcessDelay);
    }

    if (order.table) {
      await Table.findByIdAndUpdate(order.table, { status: 'occupied', currentOrder: order._id });
    }

    if (order.customerPhone) {
      let customer = await Customer.findOne({ tenant: req.tenantId, phone: order.customerPhone });
      if (customer) {
        customer.totalVisits += 1;
        customer.totalSpent += order.totalAmount;
        await customer.save();
      }
    }

    await AuditLog.create({
      tenant: req.tenantId, user: req.user.id, action: 'order.create',
      resource: 'Order', resourceId: order._id, details: { amount: order.totalAmount, type: order.type },
    });

    res.status(201).json({ success: true, data: order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getOrders = async (req, res) => {
  try {
    const { status, type, table, branch, startDate, endDate, search, page = 1, limit = 50 } = req.query;
    const query = { tenant: req.tenantId };
    if (status) query.status = status;
    if (type) query.type = type;
    if (table) query.table = table;
    if (branch) query.branch = branch;
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }
    if (search) {
      query.$or = [
        { orderNumber: { $regex: search, $options: 'i' } },
        { customerName: { $regex: search, $options: 'i' } },
        { customerPhone: { $regex: search, $options: 'i' } },
      ];
    }
    const orders = await Order.find(query)
      .populate('table', 'number')
      .populate('items.menuItem', 'name')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));
    const total = await Order.countDocuments(query);
    res.json({ success: true, data: orders, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getOrder = async (req, res) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, tenant: req.tenantId })
      .populate('table', 'number')
      .populate('items.menuItem')
      .populate('servedBy', 'name')
      .populate('preparedBy', 'name');
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    res.json({ success: true, data: order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const order = await Order.findOneAndUpdate(
      { _id: req.params.id, tenant: req.tenantId },
      { status, updatedAt: Date.now() },
      { new: true }
    );
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

    if (status === 'completed' || status === 'cancelled') {
      if (order.table) {
        await Table.findByIdAndUpdate(order.table, { status: 'available', currentOrder: null });
      }
    }

    if (status === 'completed' && order.customerPhone) {
      await Customer.findOneAndUpdate(
        { tenant: req.tenantId, phone: order.customerPhone },
        { $inc: { totalVisits: 0, totalSpent: order.totalAmount } }
      );
    }

    res.json({ success: true, data: order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.addPayment = async (req, res) => {
  try {
    const { method, amount, referenceNumber } = req.body;
    const order = await Order.findOne({ _id: req.params.id, tenant: req.tenantId });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

    order.payments.push({ method, amount, referenceNumber, status: 'completed', paidAt: new Date() });
    order.paidAmount = order.payments.reduce((sum, p) => sum + (p.status === 'completed' ? p.amount : 0), 0);
    order.changeAmount = Math.max(0, order.paidAmount - order.totalAmount);

    if (order.paidAmount >= order.totalAmount) {
      order.status = 'completed';
    }

    order.updatedAt = Date.now();
    await order.save();

    if (order.table && order.status === 'completed') {
      await Table.findByIdAndUpdate(order.table, { status: 'available', currentOrder: null });
    }

    res.json({ success: true, data: order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.holdOrder = async (req, res) => {
  try {
    const order = await Order.findOneAndUpdate(
      { _id: req.params.id, tenant: req.tenantId },
      { status: 'hold', updatedAt: Date.now() },
      { new: true }
    );
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    res.json({ success: true, data: order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.voidOrder = async (req, res) => {
  try {
    const { reason } = req.body;
    const order = await Order.findOneAndUpdate(
      { _id: req.params.id, tenant: req.tenantId },
      { status: 'cancelled', voidReason: reason, updatedAt: Date.now() },
      { new: true }
    );
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    if (order.table) {
      const activeOrders = await Order.countDocuments({ table: order.table, status: 'pending', _id: { $ne: order._id } });
      if (activeOrders === 0) {
        await Table.findByIdAndUpdate(order.table, { status: 'available', currentOrder: null });
      }
    }
    res.json({ success: true, data: order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.addOrderItem = async (req, res) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, tenant: req.tenantId });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

    const { menuItem, name, quantity, unitPrice, modifiers, notes } = req.body;
    const menuItemStr = typeof menuItem === 'object' ? menuItem._id?.toString() : menuItem?.toString();

    const existingIdx = order.items.findIndex(item => {
      const itemMid = typeof item.menuItem === 'object' ? item.menuItem?._id?.toString() : item.menuItem?.toString();
      if (itemMid !== menuItemStr) return false;
      const aMods = item.modifiers?.[0]?.options?.map(o => o.name).sort().join(',') || '';
      const bMods = modifiers?.[0]?.options?.map(o => o.name).sort().join(',') || '';
      return aMods === bMods && (item.notes || '') === (notes || '');
    });

    if (existingIdx !== -1) {
      const existing = order.items[existingIdx];
      existing.quantity += quantity;
      existing.totalPrice = existing.quantity * existing.unitPrice;
      if (existing.modifiers) {
        existing.modifiers.forEach(mod => {
          if (mod.options) {
            mod.options.forEach(opt => { existing.totalPrice += opt.price * existing.quantity; });
          }
        });
      }
    } else {
      let totalPrice = quantity * unitPrice;
      if (modifiers) {
        modifiers.forEach(mod => {
          if (mod.options) {
            mod.options.forEach(opt => { totalPrice += opt.price * quantity; });
          }
        });
      }
      order.items.push({ menuItem: menuItemStr, name, quantity, unitPrice, totalPrice, modifiers, notes });
    }

    let subtotal = 0;
    order.items.forEach(item => {
      item.totalPrice = item.quantity * item.unitPrice;
      if (item.modifiers) {
        item.modifiers.forEach(mod => {
          if (mod.options) {
            mod.options.forEach(opt => { item.totalPrice += opt.price * item.quantity; });
          }
        });
      }
      subtotal += item.totalPrice;
    });
    order.subtotal = subtotal;
    const taxAmount = order.taxExempt ? 0 : subtotal * (order.taxRate != null ? order.taxRate : 13) / 100;
    order.taxAmount = taxAmount;
    const discountAmount = order.discountType === 'percentage'
      ? subtotal * (order.discountAmount || 0) / 100
      : (order.discountAmount || 0);
    order.discountAmount = discountAmount;
    order.totalAmount = Math.max(0, subtotal + taxAmount - discountAmount + (order.serviceCharge || 0) + (order.deliveryCharge || 0));

    order.updatedAt = Date.now();
    await order.save();
    res.json({ success: true, data: order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.removeOrderItem = async (req, res) => {
  try {
    const { itemId } = req.params;
    const { decrement } = req.query;
    const order = await Order.findOne({ _id: req.params.id, tenant: req.tenantId });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

    const itemIndex = order.items.findIndex(i => i._id.toString() === itemId);
    if (itemIndex === -1) return res.status(404).json({ success: false, message: 'Item not found' });

    if (decrement === 'true' && order.items[itemIndex].quantity > 1) {
      order.items[itemIndex].quantity -= 1;
    } else {
      order.items.splice(itemIndex, 1);
    }

    if (order.items.length === 0) {
      order.status = 'cancelled';
      if (order.table) {
        await Table.findByIdAndUpdate(order.table, { status: 'available', currentOrder: null });
      }
    } else {
      let subtotal = 0;
      order.items.forEach(item => {
        item.totalPrice = item.quantity * item.unitPrice;
        if (item.modifiers) {
          item.modifiers.forEach(mod => {
            if (mod.options) {
              mod.options.forEach(opt => { item.totalPrice += opt.price * item.quantity; });
            }
          });
        }
        subtotal += item.totalPrice;
      });
      order.subtotal = subtotal;
      const taxAmount = order.taxExempt ? 0 : subtotal * (order.taxRate != null ? order.taxRate : 13) / 100;
      order.taxAmount = taxAmount;
      const discountAmount = order.discountType === 'percentage'
        ? subtotal * (order.discountAmount || 0) / 100
        : (order.discountAmount || 0);
      order.discountAmount = discountAmount;
      order.totalAmount = Math.max(0, subtotal + taxAmount - discountAmount + (order.serviceCharge || 0) + (order.deliveryCharge || 0));
    }

    order.updatedAt = Date.now();
    await order.save();
    res.json({ success: true, data: order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.refundOrder = async (req, res) => {
  try {
    const { reason } = req.body;
    const order = await Order.findOne({ _id: req.params.id, tenant: req.tenantId });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

    order.status = 'refunded';
    order.refundReason = reason;
    order.payments.forEach(p => { if (p.status === 'completed') p.status = 'refunded'; });
    order.updatedAt = Date.now();
    await order.save();

    if (order.table) {
      await Table.findByIdAndUpdate(order.table, { status: 'available', currentOrder: null });
    }

    res.json({ success: true, data: order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getTodayOrders = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const orders = await Order.find({
      tenant: req.tenantId,
      createdAt: { $gte: today },
    }).sort({ createdAt: -1 });
    res.json({ success: true, data: orders });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.syncOfflineOrder = async (req, res) => {
  try {
    const orderData = req.body;
    orderData.tenant = req.tenantId;
    orderData.isOfflineOrder = true;
    orderData.orderNumber = await generateOrderNumber(req.tenantId);

    let subtotal = 0;
    orderData.items.forEach(item => {
      item.totalPrice = item.quantity * item.unitPrice;
      subtotal += item.totalPrice;
    });
    orderData.subtotal = subtotal;
    const taxAmount = subtotal * (orderData.taxRate != null ? orderData.taxRate : 13) / 100;
    orderData.taxAmount = taxAmount;
    orderData.totalAmount = subtotal + taxAmount - (orderData.discountAmount || 0);

    const order = await Order.create(orderData);
    res.status(201).json({ success: true, data: order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
