import React, { useState, useEffect } from 'react';
import { staffAPI, reportAPI, authAPI } from '../../api/axios';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'react-toastify';
import Sidebar from '../../components/common/Sidebar';

const StaffPage = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('list');
  const [staff, setStaff] = useState([]);
  const [performance, setPerformance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', role: 'waiter', branch: '', salesTarget: 0, commissionRate: 0 });
  const [clockStatus, setClockStatus] = useState({ clockedIn: user?.clockedIn || false });

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    try {
      const [staffRes, perfRes] = await Promise.all([
        staffAPI.getStaff(), reportAPI.getStaffPerformance({ startDate: new Date(new Date().setDate(1)).toISOString().split('T')[0] }).catch(() => ({ data: { data: [] } }))
      ]);
      setStaff(staffRes.data.data);
      setPerformance(perfRes.data.data || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleClock = async () => {
    try { const res = await staffAPI.clockInOut(); setClockStatus(res.data.data); toast.success(res.data.data.clockedIn ? 'Clocked in' : 'Clocked out'); }
    catch (err) { toast.error('Failed to clock'); }
  };

  const openCreate = () => { setEditing(null); setForm({ name: '', email: '', phone: '', password: '', role: 'waiter', branch: '', salesTarget: 0, commissionRate: 0 }); setShowModal(true); };
  const openEdit = (s) => { setEditing(s); setForm({ name: s.name, email: s.email, phone: s.phone || '', password: '', role: s.role, branch: s.branch || '', salesTarget: s.salesTarget || 0, commissionRate: s.commissionRate || 0 }); setShowModal(true); };

  const handleSave = async () => {
    try {
      const payload = { ...form };
      if (!payload.branch) delete payload.branch;
      if (!payload.password && editing) delete payload.password;
      if (editing) { await staffAPI.updateStaff(editing._id, payload); toast.success('Staff updated'); }
      else { await staffAPI.createStaff(payload); toast.success('Staff added'); }
      setShowModal(false); fetchAll();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to save'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Deactivate this staff member?')) return;
    try { await staffAPI.deleteStaff(id); toast.success('Staff deactivated'); fetchAll(); }
    catch (err) { toast.error('Failed'); }
  };

  const filtered = staff.filter(s => search === '' || s.name.toLowerCase().includes(search.toLowerCase()) || s.email.toLowerCase().includes(search.toLowerCase()));
  const roleColors = { owner: 'warning', manager: 'info', cashier: 'success', waiter: 'default' };

  const activeCount = staff.filter(s => s.isActive).length;
  const clockedInCount = staff.filter(s => s.clockedIn).length;

  const getInitials = (name) => {
    if (!name) return '?';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  if (loading) return <div className="app-layout"><Sidebar /><main className="main-content"><div className="spinner" /></main></div>;

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div className="topbar">
          <h2>Staff</h2>
          <div className="flex-center gap-8">
            <button className={`btn btn-sm ${clockStatus.clockedIn ? 'btn-success' : 'btn-outline'}`} onClick={handleClock}>
              {clockStatus.clockedIn ? 'Clocked In' : 'Clock In'}
            </button>
          </div>
        </div>
        <div className="page-content">
          <div className="tabs">
            <button className={`tab ${activeTab === 'list' ? 'active' : ''}`} onClick={() => setActiveTab('list')}>Staff ({staff.length})</button>
            <button className={`tab ${activeTab === 'performance' ? 'active' : ''}`} onClick={() => setActiveTab('performance')}>Performance</button>
          </div>

          {activeTab === 'list' && (
            <div>
              <div className="grid grid-3 gap-16 mb-16">
                <div className="card">
                  <div className="flex-between">
                    <div>
                      <div className="text-xs text-muted mb-4">Total Staff</div>
                      <div className="font-bold" style={{ fontSize: 28, lineHeight: 1 }}>{staff.length}</div>
                    </div>
                    <div className="badge badge-info">All</div>
                  </div>
                </div>
                <div className="card">
                  <div className="flex-between">
                    <div>
                      <div className="text-xs text-muted mb-4">Active</div>
                      <div className="font-bold" style={{ fontSize: 28, lineHeight: 1, color: 'var(--success)' }}>{activeCount}</div>
                    </div>
                    <div className="badge badge-success">{staff.length > 0 ? Math.round((activeCount / staff.length) * 100) : 0}%</div>
                  </div>
                </div>
                <div className="card">
                  <div className="flex-between">
                    <div>
                      <div className="text-xs text-muted mb-4">Clocked In</div>
                      <div className="font-bold" style={{ fontSize: 28, lineHeight: 1, color: 'var(--warning)' }}>{clockedInCount}</div>
                    </div>
                    <div className="badge badge-warning">Now</div>
                  </div>
                </div>
              </div>

              <div className="toolbar mb-16">
                <div className="search-box">
                  <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search staff by name or email..." />
                </div>
                <button className="btn btn-primary" onClick={openCreate}>Add Staff</button>
              </div>

              <div className="card" style={{ padding: 0 }}>
                {filtered.length === 0 ? (
                  <div className="empty-state">
                    <h3>No staff members</h3>
                    <p className="text-sm text-muted">Staff will appear here once added.</p>
                  </div>
                ) : (
                  <div className="table-wrapper">
                    <table>
                      <thead>
                        <tr>
                          <th>Staff</th>
                          <th>Contact</th>
                          <th>Role</th>
                          <th>Status</th>
                          <th>Target</th>
                          <th>Commission</th>
                          <th className="text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filtered.map(s => (
                          <tr key={s._id}>
                            <td>
                              <div className="flex-center gap-10">
                                <div className="avatar avatar-sm" style={{ background: 'var(--primary-light)', color: 'var(--primary)' }}>{getInitials(s.name)}</div>
                                <div>
                                  <div className="font-medium">{s.name}</div>
                                  <div className="text-xs text-muted">{s.email}</div>
                                </div>
                              </div>
                            </td>
                            <td>
                              <div className="text-sm text-muted">{s.phone || '-'}</div>
                            </td>
                            <td>
                              <span className={`badge badge-${roleColors[s.role] || 'default'}`} style={{ textTransform: 'capitalize' }}>{s.role}</span>
                            </td>
                            <td>
                              <div className="flex-center gap-6">
                                <span className={`badge badge-${s.isActive ? 'success' : 'danger'}`}>{s.isActive ? 'Active' : 'Inactive'}</span>
                                <span className={`badge badge-${s.clockedIn ? 'success' : 'default'}`}>{s.clockedIn ? 'In' : 'Out'}</span>
                              </div>
                            </td>
                            <td className="text-sm">{s.salesTarget ? `Rs. ${s.salesTarget.toLocaleString()}` : '-'}</td>
                            <td className="text-sm">{s.commissionRate ? `${s.commissionRate}%` : '-'}</td>
                            <td>
                              <div className="flex-center gap-4" style={{ justifyContent: 'flex-end' }}>
                                <button className="btn btn-sm btn-ghost" onClick={() => openEdit(s)}>Edit</button>
                                <button className="btn btn-sm btn-ghost" style={{ color: 'var(--danger)' }} onClick={() => handleDelete(s._id)}>Deactivate</button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'performance' && (
            <div className="card" style={{ padding: 0 }}>
              {performance.length === 0 ? (
                <div className="empty-state">
                  <h3>No performance data yet</h3>
                  <p className="text-sm text-muted">Sales data will appear here as orders are placed.</p>
                </div>
              ) : (
                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>Staff</th>
                        <th>Orders</th>
                        <th>Total Sales</th>
                        <th>Avg Order</th>
                        <th>Target</th>
                        <th>Achieved</th>
                        <th>Commission</th>
                      </tr>
                    </thead>
                    <tbody>
                      {performance.map((p, idx) => (
                        <tr key={idx}>
                          <td>
                            <div className="flex-center gap-10">
                              <div className="avatar avatar-sm" style={{ background: 'var(--info-light)', color: 'var(--info)' }}>{getInitials(p._id?.name)}</div>
                              <div className="font-medium">{p._id?.name || 'Unknown'}</div>
                            </div>
                          </td>
                          <td><span className="badge badge-default">{p.orderCount}</span></td>
                          <td className="font-semibold">Rs. {p.totalSales?.toLocaleString()}</td>
                          <td className="text-sm">Rs. {p.avgOrderValue?.toLocaleString()}</td>
                          <td className="text-sm">{p.salesTarget ? `Rs. ${p.salesTarget.toLocaleString()}` : '-'}</td>
                          <td>
                            {p.salesTarget ? (
                              <div className="flex-center gap-6">
                                <div style={{ width: 60, height: 4, background: 'var(--border-light)', borderRadius: 2, overflow: 'hidden' }}>
                                  <div style={{ width: `${Math.min(100, Math.round((p.totalSales / p.salesTarget) * 100))}%`, height: '100%', background: 'var(--success)', borderRadius: 2 }} />
                                </div>
                                <span className="text-xs">{Math.round((p.totalSales / p.salesTarget) * 100)}%</span>
                              </div>
                            ) : '-'}
                          </td>
                          <td className="font-semibold" style={{ color: 'var(--success)' }}>{p.commissionEarned ? `Rs. ${p.commissionEarned.toLocaleString()}` : '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">{editing ? 'Edit Staff' : 'Add Staff'}</h3>
                <button className="modal-close" onClick={() => setShowModal(false)} />
              </div>
              <div className="grid grid-2 gap-12">
                <div className="form-group">
                  <label>Name</label>
                  <input value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
                </div>
                <div className="form-group">
                  <label>Role</label>
                  <select value={form.role} onChange={e => setForm({...form, role: e.target.value})}>
                    <option value="manager">Manager</option>
                    <option value="cashier">Cashier</option>
                    <option value="waiter">Waiter</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Email</label>
                <input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} />
              </div>
              <div className="grid grid-2 gap-12">
                <div className="form-group">
                  <label>Phone</label>
                  <input value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} />
                </div>
                <div className="form-group">
                  <label>{editing ? 'New Password (leave blank to keep)' : 'Password'}</label>
                  <input type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})} />
                </div>
              </div>
              <div className="section-title">Sales & Commission</div>
              <div className="grid grid-2 gap-12">
                <div className="form-group">
                  <label>Monthly Sales Target (Rs.)</label>
                  <input type="number" value={form.salesTarget} onChange={e => setForm({...form, salesTarget: Number(e.target.value)})} />
                </div>
                <div className="form-group">
                  <label>Commission Rate (%)</label>
                  <input type="number" value={form.commissionRate} onChange={e => setForm({...form, commissionRate: Number(e.target.value)})} step="0.1" />
                </div>
              </div>
              <button className="btn btn-primary mt-16" style={{ width: '100%', justifyContent: 'center' }} onClick={handleSave}>{editing ? 'Update' : 'Add'} Staff</button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default StaffPage;
