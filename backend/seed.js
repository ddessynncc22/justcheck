const mongoose = require('mongoose');
const dotenv = require('dotenv');
const config = require('./config/config');
const User = require('./models/User');
const Plan = require('./models/Plan');

dotenv.config();

const seed = async () => {
  try {
    await mongoose.connect(config.mongoUri);
    console.log('Connected to MongoDB');

    const adminExists = await User.findOne({ email: 'admin@cafesaas.com' });
    if (!adminExists) {
      await User.create({
        name: 'Super Admin',
        email: 'admin@cafesaas.com',
        password: 'Admin@123',
        role: 'superadmin',
        tenant: new mongoose.Types.ObjectId(),
        isActive: true,
      });
      console.log('Super admin created: admin@cafesaas.com / Admin@123');
    } else {
      console.log('Super admin already exists');
    }

    const plansExist = await Plan.countDocuments();
    if (plansExist === 0) {
      await Plan.insertMany([
        {
          name: 'Starter',
          description: 'Perfect for small cafes just getting started',
          price: 2999,
          interval: 'monthly',
          limits: { maxBranches: 1, maxStaff: 3, maxTables: 10, maxMenuItems: 50, storageGB: 1 },
          features: { multiBranch: false, inventory: true, loyalty: false, promotions: true, apiAccess: false, customReceipt: false, advancedReports: false },
          sortOrder: 1,
        },
        {
          name: 'Professional',
          description: 'For growing cafes with multiple staff',
          price: 5999,
          interval: 'monthly',
          limits: { maxBranches: 3, maxStaff: 10, maxTables: 50, maxMenuItems: 200, storageGB: 5 },
          features: { multiBranch: true, inventory: true, loyalty: true, promotions: true, apiAccess: false, customReceipt: true, advancedReports: true },
          sortOrder: 2,
        },
        {
          name: 'Enterprise',
          description: 'For large chains with unlimited potential',
          price: 9999,
          interval: 'monthly',
          limits: { maxBranches: 999, maxStaff: 999, maxTables: 999, maxMenuItems: 9999, storageGB: 50 },
          features: { multiBranch: true, inventory: true, loyalty: true, promotions: true, apiAccess: true, customReceipt: true, advancedReports: true },
          sortOrder: 3,
        },
      ]);
      console.log('Default plans created');
    } else {
      console.log('Plans already exist');
    }

    console.log('Seed completed');
    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
};

seed();
