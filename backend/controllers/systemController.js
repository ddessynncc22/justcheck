const mongoose = require('mongoose');
const os = require('os');
const Tenant = require('../models/Tenant');
const User = require('../models/User');
const Order = require('../models/Order');

exports.getSystemHealth = async (req, res) => {
  try {
    const dbState = mongoose.connection.readyState;
    const dbStatus = dbState === 1 ? 'connected' : 'disconnected';

    const uptime = os.uptime();
    const memory = {
      total: os.totalmem(),
      free: os.freemem(),
      usagePercent: ((os.totalmem() - os.freemem()) / os.totalmem() * 100).toFixed(2),
    };
    const cpu = os.cpus().length;

    const tenantCount = await Tenant.countDocuments();
    const userCount = await User.countDocuments();
    const orderCount = await Order.countDocuments();

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayOrders = await Order.countDocuments({ createdAt: { $gte: today } });

    res.json({
      success: true,
      data: {
        status: 'healthy',
        database: dbStatus,
        uptime: `${Math.floor(uptime / 3600)}h ${Math.floor((uptime % 3600) / 60)}m`,
        memory,
        cpu: `${cpu} cores`,
        stats: { tenants: tenantCount, users: userCount, orders: orderCount, todayOrders },
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getStatusPage = async (req, res) => {
  try {
    const dbState = mongoose.connection.readyState;
    const dbStatus = dbState === 1 ? 'operational' : 'degraded';
    res.json({
      success: true,
      data: {
        service: 'CafeSaaS',
        status: dbStatus === 'operational' ? 'operational' : 'degraded_performance',
        database: dbStatus,
        api: 'operational',
        lastChecked: new Date().toISOString(),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
