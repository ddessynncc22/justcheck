const Order = require('../models/Order');
const MenuItem = require('../models/MenuItem');
const Customer = require('../models/Customer');
const User = require('../models/User');

exports.getSalesReport = async (req, res) => {
  try {
    const { startDate, endDate, branch, groupBy = 'day' } = req.query;
    const start = startDate ? new Date(startDate) : new Date(new Date().setHours(0, 0, 0, 0));
    const end = endDate ? new Date(endDate) : new Date();

    const match = {
      tenant: req.tenantId,
      createdAt: { $gte: start, $lte: end },
      status: { $in: ['completed', 'served'] },
    };
    if (branch) match.branch = branch;

    let groupId;
    if (groupBy === 'day') groupId = { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } };
    else if (groupBy === 'week') groupId = { $week: '$createdAt' };
    else if (groupBy === 'month') groupId = { $dateToString: { format: '%Y-%m', date: '$createdAt' } };
    else groupId = { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } };

    const paymentBreakdown = await Order.aggregate([
      { $match: match },
      { $unwind: '$payments' },
      { $match: { 'payments.status': 'completed' } },
      {
        $group: {
          _id: { period: groupId, method: '$payments.method' },
          amount: { $sum: '$payments.amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.period': 1, '_id.method': 1 } },
    ]);

    const sales = await Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: groupId,
          totalSales: { $sum: '$subtotal' },
          totalOrders: { $sum: 1 },
          averageOrderValue: { $avg: '$subtotal' },
          totalTax: { $sum: '$taxAmount' },
          totalDiscount: { $sum: '$discountAmount' },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const totals = await Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalSales: { $sum: '$subtotal' },
          totalOrders: { $sum: 1 },
          totalItems: { $sum: { $size: '$items' } },
        },
      },
    ]);

    const methodTotals = paymentBreakdown.reduce((acc, p) => {
      acc[p._id.method] = (acc[p._id.method] || 0) + p.amount;
      return acc;
    }, {});

    const byPeriod = {};
    paymentBreakdown.forEach(p => {
      const period = p._id.period;
      if (!byPeriod[period]) byPeriod[period] = {};
      byPeriod[period][p._id.method] = p.amount;
    });

    const salesWithPayments = sales.map(s => ({
      ...s,
      payments: byPeriod[s._id] || {},
    }));

    const bills = await Order.find(match)
      .populate('table', 'number')
      .select('orderNumber createdAt customerName customerPhone items subtotal taxAmount discountAmount totalAmount paidAmount status payments')
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      success: true,
      data: {
        sales: salesWithPayments,
        totals: totals[0] || { totalSales: 0, totalOrders: 0, totalItems: 0 },
        paymentMethods: methodTotals,
        bills,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getTopSellingItems = async (req, res) => {
  try {
    const { startDate, endDate, limit = 10 } = req.query;
    const start = startDate ? new Date(startDate) : new Date(new Date().setMonth(new Date().getMonth() - 1));
    const end = endDate ? new Date(endDate) : new Date();

    const topItems = await Order.aggregate([
      {
        $match: {
          tenant: req.tenantId,
          createdAt: { $gte: start, $lte: end },
          status: { $in: ['completed', 'served'] },
        },
      },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.menuItem',
          name: { $first: '$items.name' },
          totalQuantity: { $sum: '$items.quantity' },
          totalRevenue: { $sum: '$items.totalPrice' },
          orderCount: { $sum: 1 },
        },
      },
      { $sort: { totalQuantity: -1 } },
      { $limit: Number(limit) },
    ]);

    res.json({ success: true, data: topItems });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getProfitReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const start = startDate ? new Date(startDate) : new Date(new Date().setMonth(new Date().getMonth() - 1));
    const end = endDate ? new Date(endDate) : new Date();

    const orders = await Order.find({
      tenant: req.tenantId,
      createdAt: { $gte: start, $lte: end },
      status: { $in: ['completed', 'served'] },
    }).populate('items.menuItem');

    let totalRevenue = 0;
    let totalCost = 0;

    orders.forEach(order => {
      totalRevenue += order.totalAmount;
      order.items.forEach(item => {
        if (item.menuItem) {
          totalCost += item.unitPrice * item.quantity * 0.4;
        }
      });
    });

    res.json({
      success: true,
      data: {
        totalRevenue,
        totalCost,
        grossProfit: totalRevenue - totalCost,
        profitMargin: totalRevenue > 0 ? ((totalRevenue - totalCost) / totalRevenue * 100) : 0,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getStaffPerformance = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const start = startDate ? new Date(startDate) : new Date(new Date().setMonth(new Date().getMonth() - 1));
    const end = endDate ? new Date(endDate) : new Date();

    const performance = await Order.aggregate([
      {
        $match: {
          tenant: req.tenantId,
          createdAt: { $gte: start, $lte: end },
          status: { $in: ['completed', 'served'] },
          servedBy: { $exists: true },
        },
      },
      {
        $group: {
          _id: '$servedBy',
          totalSales: { $sum: '$totalAmount' },
          orderCount: { $sum: 1 },
          averageOrderValue: { $avg: '$totalAmount' },
        },
      },
      { $sort: { totalSales: -1 } },
    ]);

    await User.populate(performance, { path: '_id', select: 'name email role' });

    res.json({ success: true, data: performance });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getVatReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const start = startDate ? new Date(startDate) : new Date(new Date().setMonth(new Date().getMonth() - 1));
    const end = endDate ? new Date(endDate) : new Date();

    const vatData = await Order.aggregate([
      {
        $match: {
          tenant: req.tenantId,
          createdAt: { $gte: start, $lte: end },
          status: { $in: ['completed', 'served'] },
        },
      },
      {
        $group: {
          _id: null,
          totalSales: { $sum: '$subtotal' },
          totalTax: { $sum: '$taxAmount' },
          totalOrders: { $sum: 1 },
        },
      },
    ]);

    res.json({
      success: true,
      data: vatData[0] || { totalSales: 0, totalTax: 0, totalOrders: 0 },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getInventoryReport = async (req, res) => {
  try {
    const { Ingredient, StockMovement } = require('../models/Inventory');
    const totalIngredients = await Ingredient.countDocuments({ tenant: req.tenantId, isActive: true });
    const lowStockItems = await Ingredient.countDocuments({
      tenant: req.tenantId, isActive: true,
      $expr: { $lte: ['$currentStock', '$minimumStock'] },
    });
    const totalStockValue = await Ingredient.aggregate([
      { $match: { tenant: req.tenantId, isActive: true } },
      { $group: { _id: null, total: { $sum: { $multiply: ['$currentStock', '$unitCost'] } } } },
    ]);
    res.json({
      success: true,
      data: {
        totalIngredients,
        lowStockItems,
        totalStockValue: totalStockValue[0]?.total || 0,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getDashboardSummary = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const now = new Date();

    const todaySales = await Order.aggregate([
      { $match: { tenant: req.tenantId, createdAt: { $gte: today, $lte: now }, status: { $in: ['completed', 'served'] } } },
      { $group: { _id: null, total: { $sum: '$totalAmount' }, count: { $sum: 1 } } },
    ]);

    const activeOrders = await Order.countDocuments({
      tenant: req.tenantId,
      status: { $in: ['pending', 'confirmed', 'preparing', 'ready'] },
    });

    const Table = require('../models/Table');
    const occupiedTables = await Table.countDocuments({ tenant: req.tenantId, status: 'occupied' });
    const totalTables = await Table.countDocuments({ tenant: req.tenantId, isActive: true });

    const customerCount = await Customer.countDocuments({ tenant: req.tenantId });

    const { Ingredient } = require('../models/Inventory');
    const lowStock = await Ingredient.countDocuments({
      tenant: req.tenantId,
      $expr: { $lte: ['$currentStock', '$minimumStock'] },
    });

    res.json({
      success: true,
      data: {
        todayRevenue: todaySales[0]?.total || 0,
        todayOrders: todaySales[0]?.count || 0,
        activeOrders,
        tableOccupancy: totalTables > 0 ? Math.round((occupiedTables / totalTables) * 100) : 0,
        totalCustomers: customerCount,
        lowStockAlerts: lowStock,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
