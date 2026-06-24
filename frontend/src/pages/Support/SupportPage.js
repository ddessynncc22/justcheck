import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supportAPI } from '../../api/axios';
import { toast } from 'react-toastify';
import Sidebar from '../../components/common/Sidebar';

const statusColors = { open: 'warning', in_progress: 'info', waiting_on_customer: 'default', resolved: 'success', closed: 'default' };

const SupportPage = () => {
  const { isSuperAdmin } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [message, setMessage] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({ subject: '', description: '', category: 'technical', priority: 'medium' });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => { fetchTickets(); }, []);

  const fetchTickets = async () => {
    try { const res = await supportAPI.getTickets(); setTickets(res.data.data); }
    catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const openTicket = async (id) => {
    try { const res = await supportAPI.getTicket(id); setSelectedTicket(res.data.data); }
    catch (err) { toast.error('Failed to load ticket'); }
  };

  const sendMessage = async () => {
    if (!message.trim()) return;
    try { await supportAPI.addMessage(selectedTicket._id, { message }); setMessage(''); openTicket(selectedTicket._id); }
    catch (err) { toast.error('Failed to send'); }
  };

  const createTicket = async () => {
    try { await supportAPI.createTicket(form); toast.success('Ticket created'); setShowNew(false); fetchTickets(); setForm({ subject: '', description: '', category: 'technical', priority: 'medium' }); }
    catch (err) { toast.error('Failed to create'); }
  };

  const updateStatus = async (id, status) => {
    try { await supportAPI.updateTicketStatus(id, { status }); toast.success('Status updated'); fetchTickets(); if (selectedTicket?._id === id) openTicket(id); }
    catch (err) { toast.error('Failed to update'); }
  };

  const filteredTickets = statusFilter === 'all' ? tickets : tickets.filter(t => t.status === statusFilter);

  if (loading) return <div className="app-layout"><Sidebar /><main className="main-content"><div className="spinner" /></main></div>;

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div className="topbar">
          <h2>Support</h2>
          {!isSuperAdmin && <button className="btn btn-primary" onClick={() => setShowNew(true)}>New Ticket</button>}
        </div>
        <div className="page-content">
          <div style={{ display: 'grid', gridTemplateColumns: selectedTicket ? '360px 1fr' : '1fr', gap: 20, alignItems: 'start' }}>
            <div className="card" style={{ padding: 0 }}>
              <div style={{ padding: '16px 16px 12px', borderBottom: '1px solid var(--border)' }}>
                <h3 className="font-semibold" style={{ marginBottom: 12 }}>Tickets ({tickets.length})</h3>
                <div className="chip-group">
                  {['all', ...Object.keys(statusColors)].map(s => (
                    <span key={s} className={`chip ${statusFilter === s ? 'active' : ''}`} onClick={() => setStatusFilter(s)}>
                      {s === 'all' ? 'All' : s.replace('_', ' ')}
                    </span>
                  ))}
                </div>
              </div>
              {filteredTickets.length === 0 ? (
                <div className="empty-state" style={{ padding: 40 }}>
                  <h3>No tickets</h3>
                  <p>Create a ticket to get help from our team.</p>
                </div>
              ) : (
                <div style={{ padding: 8 }}>
                  {filteredTickets.map(ticket => (
                    <div
                      key={ticket._id}
                      className={`card ${selectedTicket?._id === ticket._id ? '' : ''}`}
                      onClick={() => openTicket(ticket._id)}
                      style={{
                        padding: '12px', cursor: 'pointer', marginBottom: 4, borderRadius: 'var(--radius)',
                        background: selectedTicket?._id === ticket._id ? 'var(--primary-light)' : 'transparent',
                        border: selectedTicket?._id === ticket._id ? '1px solid var(--primary)' : '1px solid transparent',
                        transition: 'var(--transition)',
                      }}
                    >
                      <div className="flex-between" style={{ marginBottom: 6 }}>
                        <span className="font-medium text-sm" style={{ lineHeight: 1.3 }}>{ticket.subject}</span>
                        <span className={`badge badge-${statusColors[ticket.status] || 'default'}`} style={{ fontSize: 11, whiteSpace: 'nowrap', marginLeft: 8 }}>{ticket.status.replace('_', ' ')}</span>
                      </div>
                      <div className="flex gap-8" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        <span className="badge badge-default" style={{ fontSize: 11 }}>{ticket.category}</span>
                        <span>{ticket.priority} priority</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {selectedTicket && (
              <div className="card" style={{ display: 'flex', flexDirection: 'column', minHeight: 400 }}>
                <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: 16, marginBottom: 16 }}>
                  <div className="flex-between">
                    <h3 className="font-semibold">{selectedTicket.subject}</h3>
                    {isSuperAdmin && (
                      <select
                        value={selectedTicket.status}
                        onChange={e => updateStatus(selectedTicket._id, e.target.value)}
                        className="text-sm"
                        style={{ padding: '4px 8px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', fontSize: 12, background: 'var(--bg)' }}
                      >
                        <option value="open">Open</option>
                        <option value="in_progress">In Progress</option>
                        <option value="waiting_on_customer">Waiting</option>
                        <option value="resolved">Resolved</option>
                        <option value="closed">Closed</option>
                      </select>
                    )}
                  </div>
                  <div className="flex-center gap-8" style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 8 }}>
                    <span className="badge badge-default">{selectedTicket.category}</span>
                    <span>{selectedTicket.priority} priority</span>
                    <span className={`badge badge-${statusColors[selectedTicket.status] || 'default'}`}>{selectedTicket.status.replace('_', ' ')}</span>
                  </div>
                </div>
                <div style={{ flex: 1, overflow: 'auto', marginBottom: 16 }}>
                  {selectedTicket.messages?.length === 0 ? (
                    <div className="empty-state" style={{ padding: 40 }}><p>No messages yet. Send the first message.</p></div>
                  ) : (
                    selectedTicket.messages?.map((msg, i) => (
                      <div key={i} style={{
                        padding: '12px 16px', marginBottom: 12, borderRadius: 'var(--radius-md)',
                        background: i === selectedTicket.messages.length - 1 ? 'var(--primary-light)' : 'var(--bg)',
                        border: '1px solid var(--border-light)',
                        position: 'relative',
                      }}>
                        <div className="flex-between" style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 6 }}>
                          <span className="font-medium">{msg.sender?.name || 'User'}</span>
                          <span>{new Date(msg.createdAt).toLocaleString()}</span>
                        </div>
                        <p className="text-sm" style={{ lineHeight: 1.5 }}>{msg.message}</p>
                      </div>
                    ))
                  )}
                </div>
                <div className="flex gap-8" style={{ borderTop: '1px solid var(--border)', paddingTop: 16 }}>
                  <input
                    value={message}
                    onChange={e => setMessage(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && sendMessage()}
                    placeholder="Type your message..."
                    className="search-box"
                    style={{ flex: 1 }}
                  />
                  <button className="btn btn-primary" onClick={sendMessage}>Send</button>
                </div>
              </div>
            )}
          </div>
        </div>

        {showNew && (
          <div className="modal-overlay" onClick={() => setShowNew(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">New Support Ticket</h3>
                <button className="modal-close" onClick={() => setShowNew(false)}>+</button>
              </div>
              <div className="form-group">
                <label>Subject</label>
                <input value={form.subject} onChange={e => setForm({...form, subject: e.target.value})} />
              </div>
              <div className="grid grid-2">
                <div className="form-group">
                  <label>Category</label>
                  <select value={form.category} onChange={e => setForm({...form, category: e.target.value})}>
                    <option value="technical">Technical</option>
                    <option value="billing">Billing</option>
                    <option value="feature">Feature Request</option>
                    <option value="account">Account</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Priority</label>
                  <select value={form.priority} onChange={e => setForm({...form, priority: e.target.value})}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} rows={4} />
              </div>
              <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={createTicket}>Create Ticket</button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default SupportPage;
