const Table = require('../models/Table');
const AuditLog = require('../models/AuditLog');

exports.getTables = async (req, res) => {
  try {
    const { branch, status, section } = req.query;
    const query = { tenant: req.tenantId };
    if (branch) query.branch = branch;
    if (status) query.status = status;
    if (section) query.section = section;
    const tables = await Table.find(query).sort({ sortOrder: 1, number: 1 });
    res.json({ success: true, data: tables });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createTable = async (req, res) => {
  try {
    const data = { ...req.body, tenant: req.tenantId };
    const table = await Table.create(data);
    res.status(201).json({ success: true, data: table });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateTable = async (req, res) => {
  try {
    const table = await Table.findOneAndUpdate(
      { _id: req.params.id, tenant: req.tenantId },
      { ...req.body, updatedAt: Date.now() },
      { new: true, runValidators: true }
    );
    if (!table) return res.status(404).json({ success: false, message: 'Table not found' });
    res.json({ success: true, data: table });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteTable = async (req, res) => {
  try {
    await Table.findOneAndDelete({ _id: req.params.id, tenant: req.tenantId });
    res.json({ success: true, message: 'Table deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.bulkDeleteTables = async (req, res) => {
  try {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids) || ids.length === 0) return res.status(400).json({ success: false, message: 'No table IDs provided' });
    const result = await Table.deleteMany({ _id: { $in: ids }, tenant: req.tenantId });
    res.json({ success: true, message: `${result.deletedCount} table(s) deleted` });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.bulkCreateTables = async (req, res) => {
  try {
    const { prefix, start, end, section, capacity, branch } = req.body;
    const tables = [];
    for (let i = start; i <= end; i++) {
      tables.push({
        tenant: req.tenantId,
        branch,
        number: `${prefix}${i}`,
        capacity,
        section,
        status: 'available',
      });
    }
    const created = await Table.insertMany(tables);
    res.status(201).json({ success: true, data: created });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.mergeTables = async (req, res) => {
  try {
    const { tableIds } = req.body;
    await Table.updateMany(
      { _id: { $in: tableIds }, tenant: req.tenantId },
      { status: 'occupied' }
    );
    res.json({ success: true, message: 'Tables merged' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.transferTable = async (req, res) => {
  try {
    const { fromTableId, toTableId } = req.body;
    const fromTable = await Table.findOne({ _id: fromTableId, tenant: req.tenantId });
    const toTable = await Table.findOne({ _id: toTableId, tenant: req.tenantId });
    if (!fromTable || !toTable) return res.status(404).json({ success: false, message: 'Table not found' });

    const Order = require('../models/Order');
    await Order.findOneAndUpdate(
      { _id: fromTable.currentOrder, tenant: req.tenantId },
      { table: toTableId, updatedAt: Date.now() }
    );

    fromTable.status = 'available';
    fromTable.currentOrder = null;
    toTable.status = 'occupied';
    toTable.currentOrder = fromTable.currentOrder;
    await fromTable.save();
    await toTable.save();

    res.json({ success: true, message: 'Table transferred' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
