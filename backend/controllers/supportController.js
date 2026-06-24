const SupportTicket = require('../models/SupportTicket');

exports.getTickets = async (req, res) => {
  try {
    const { status, priority, category, page = 1, limit = 20 } = req.query;
    const query = {};
    if (req.user.role !== 'superadmin') query.tenant = req.tenantId;
    if (status) query.status = status;
    if (priority) query.priority = priority;
    if (category) query.category = category;

    const tickets = await SupportTicket.find(query)
      .populate('user', 'name email')
      .populate('assignedTo', 'name email')
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));
    const total = await SupportTicket.countDocuments(query);
    res.json({ success: true, data: tickets, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createTicket = async (req, res) => {
  try {
    const data = {
      ...req.body,
      tenant: req.user.role === 'superadmin' ? undefined : req.tenantId,
      user: req.user.id,
    };
    const ticket = await SupportTicket.create(data);
    res.status(201).json({ success: true, data: ticket });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getTicket = async (req, res) => {
  try {
    const query = { _id: req.params.id };
    if (req.user.role !== 'superadmin') query.tenant = req.tenantId;
    const ticket = await SupportTicket.findOne(query)
      .populate('user', 'name email')
      .populate('assignedTo', 'name email')
      .populate('messages.sender', 'name email');
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found' });
    res.json({ success: true, data: ticket });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.addMessage = async (req, res) => {
  try {
    const query = { _id: req.params.id };
    if (req.user.role !== 'superadmin') query.tenant = req.tenantId;
    const ticket = await SupportTicket.findOne(query);
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found' });

    ticket.messages.push({ sender: req.user.id, message: req.body.message, createdAt: new Date() });
    ticket.updatedAt = Date.now();
    await ticket.save();

    res.json({ success: true, data: ticket });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateTicketStatus = async (req, res) => {
  try {
    const { status, assignedTo } = req.body;
    const update = { status, updatedAt: Date.now() };
    if (assignedTo) update.assignedTo = assignedTo;

    const ticket = await SupportTicket.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found' });
    res.json({ success: true, data: ticket });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
