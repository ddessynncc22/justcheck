import React, { useState, useEffect } from 'react';
import { customerAPI } from '../../api/axios';
import { toast } from 'react-toastify';
import Sidebar from '../../components/common/Sidebar';

const CustomersPage = () => {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [showDetail, setShowDetail] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [addForm, setAddForm] = useState({ name: '', phone: '', email: '', address: '', notes: '' });
  const [loyaltyForm, setLoyaltyForm] = useState({ points: 0 });

  useEffect(() => { fetchCustomers(); }, []);

  const fetchCustomers = async (query = '') => {
    try {
      const params = query ? { search: query } : {};
      const res = await customerAPI.getCustomers(params);
      setCustomers(res.data.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleSearch = (e) => {
    setSearch(e.target.value);
    if (e.target.value.length > 2) fetchCustomers(e.target.value);
    if (e.target.value.length === 0) fetchCustomers();
  };

  const viewDetail = async (c) => {
    setSelected(c);
    try {
      const res = await customerAPI.getCustomer(c._id);
      setDetail(res.data.data);
      setShowDetail(true);
    } catch (err) { toast.error('Failed to load details'); }
  };

  const handleAddLoyalty = async () => {
    if (!loyaltyForm.points) return;
    try {
      await customerAPI.addLoyaltyPoints(selected._id, loyaltyForm);
      toast.success('Loyalty points added');
      setLoyaltyForm({ points: 0 });
      viewDetail(selected);
    } catch (err) { toast.error('Failed to add points'); }
  };

  const handleAddCustomer = async () => {
    try {
      await customerAPI.createCustomer(addForm);
      toast.success('Customer created');
      setShowAdd(false);
      setAddForm({ name: '', phone: '', email: '', address: '', notes: '' });
      fetchCustomers();
    } catch (err) { toast.error('Failed to create'); }
  };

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
          <h2>Customers</h2>
          <div className="flex-center gap-8">
            <span className="badge badge-info">{customers.length} total</span>
          </div>
        </div>
        <div className="page-content">
          <div className="toolbar mb-16">
            <div className="search-box">
              <input value={search} onChange={handleSearch} placeholder="Search by name, phone, or email..." />
            </div>
            <button className="btn btn-primary" onClick={() => setShowAdd(true)}>Add Customer</button>
          </div>

          <div className="card" style={{ padding: 0 }}>
            {customers.length === 0 ? (
              <div className="empty-state">
                <h3>No customers found</h3>
                <p className="text-sm text-muted">Customers will appear here once they place orders or you add them manually.</p>
              </div>
            ) : (
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Customer</th>
                      <th>Contact</th>
                      <th>Visits</th>
                      <th>Total Spent</th>
                      <th>Loyalty Points</th>
                      <th className="text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customers.map(c => (
                      <tr key={c._id} style={{ cursor: 'pointer' }} onClick={() => viewDetail(c)}>
                        <td>
                          <div className="flex-center gap-10">
                            <div className="avatar avatar-sm" style={{ background: 'var(--warning-light)', color: 'var(--warning)' }}>{getInitials(c.name)}</div>
                            <div>
                              <div className="font-medium">{c.name || 'Unknown'}</div>
                              {c.email && <div className="text-xs text-muted">{c.email}</div>}
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="text-sm">{c.phone || <span className="text-muted">-</span>}</div>
                        </td>
                        <td>
                          <span className="badge badge-default">{c.totalVisits} visits</span>
                        </td>
                        <td className="font-semibold">Rs. {c.totalSpent?.toLocaleString() || 0}</td>
                        <td>
                          <span className="badge badge-warning">{c.loyaltyPoints || 0} pts</span>
                        </td>
                        <td>
                          <div className="flex-center gap-4" style={{ justifyContent: 'flex-end' }} onClick={e => e.stopPropagation()}>
                            <button className="btn btn-sm btn-ghost" onClick={() => viewDetail(c)}>View</button>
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

        {showDetail && detail && (
          <div className="modal-overlay" onClick={() => setShowDetail(false)}>
            <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <div className="flex-center gap-10">
                  <div className="avatar" style={{ background: 'var(--warning-light)', color: 'var(--warning)', width: 36, height: 36, fontSize: 14 }}>{getInitials(detail.name)}</div>
                  <h3 className="modal-title">{detail.name || 'Customer'}</h3>
                </div>
                <button className="modal-close" onClick={() => setShowDetail(false)} />
              </div>

              <div className="grid grid-2 gap-12 mb-16">
                <div className="card" style={{ padding: 14 }}>
                  <div className="text-xs text-muted mb-4">Phone</div>
                  <div className="font-medium">{detail.phone || '-'}</div>
                </div>
                <div className="card" style={{ padding: 14 }}>
                  <div className="text-xs text-muted mb-4">Email</div>
                  <div className="font-medium">{detail.email || '-'}</div>
                </div>
                <div className="card" style={{ padding: 14 }}>
                  <div className="text-xs text-muted mb-4">Total Visits</div>
                  <div className="font-bold" style={{ fontSize: 20, lineHeight: 1 }}>{detail.totalVisits || 0}</div>
                </div>
                <div className="card" style={{ padding: 14 }}>
                  <div className="text-xs text-muted mb-4">Total Spent</div>
                  <div className="font-bold" style={{ fontSize: 20, lineHeight: 1, color: 'var(--success)' }}>Rs. {detail.totalSpent?.toLocaleString() || 0}</div>
                </div>
              </div>

              <div className="section-title">Loyalty Points</div>
              <div className="flex-between mb-16" style={{ padding: '12px 16px', background: 'var(--bg-card)', borderRadius: 'var(--radius)', border: '1px solid var(--border-light)' }}>
                <div>
                  <div className="font-bold" style={{ fontSize: 28, lineHeight: 1, color: 'var(--warning)' }}>{detail.loyaltyPoints || 0}</div>
                  <div className="text-xs text-muted mt-4">points</div>
                </div>
                <div className="flex-center gap-8">
                  <input type="number" placeholder="Points" value={loyaltyForm.points} onChange={e => setLoyaltyForm({ points: Number(e.target.value) })}
                    className="form-group" style={{ width: 100, margin: 0 }} />
                  <button className="btn btn-sm btn-warning" onClick={handleAddLoyalty}>Add Points</button>
                </div>
              </div>

              {detail.address && <div className="text-sm mb-4"><span className="text-muted">Address:</span> {detail.address}</div>}
              {detail.notes && <div className="text-sm mb-12"><span className="text-muted">Notes:</span> {detail.notes}</div>}

              <div className="section-title">Recent Orders</div>
              {detail.recentOrders?.length > 0 ? (
                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>Order #</th>
                        <th>Date</th>
                        <th>Items</th>
                        <th>Total</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detail.recentOrders.map(o => (
                        <tr key={o._id}>
                          <td className="font-medium">#{o.orderNumber}</td>
                          <td className="text-sm text-muted">{new Date(o.createdAt).toLocaleDateString()}</td>
                          <td className="text-sm">{o.items?.length} items</td>
                          <td className="font-semibold">Rs. {o.totalAmount?.toLocaleString()}</td>
                          <td>
                            <span className={`badge badge-${o.status === 'completed' ? 'success' : o.status === 'cancelled' ? 'danger' : 'info'}`}>{o.status}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="empty-state" style={{ padding: 20 }}>
                  <p className="text-sm text-muted">No orders yet</p>
                </div>
              )}
            </div>
          </div>
        )}

        {showAdd && (
          <div className="modal-overlay" onClick={() => setShowAdd(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">Add Customer</h3>
                <button className="modal-close" onClick={() => setShowAdd(false)} />
              </div>
              <div className="form-group">
                <label>Name</label>
                <input value={addForm.name} onChange={e => setAddForm({...addForm, name: e.target.value})} />
              </div>
              <div className="grid grid-2 gap-12">
                <div className="form-group">
                  <label>Phone</label>
                  <input value={addForm.phone} onChange={e => setAddForm({...addForm, phone: e.target.value})} />
                </div>
                <div className="form-group">
                  <label>Email</label>
                  <input type="email" value={addForm.email} onChange={e => setAddForm({...addForm, email: e.target.value})} />
                </div>
              </div>
              <div className="form-group">
                <label>Address</label>
                <input value={addForm.address} onChange={e => setAddForm({...addForm, address: e.target.value})} />
              </div>
              <div className="form-group">
                <label>Notes</label>
                <textarea value={addForm.notes} onChange={e => setAddForm({...addForm, notes: e.target.value})} rows={2} />
              </div>
              <button className="btn btn-primary mt-16" style={{ width: '100%', justifyContent: 'center' }} onClick={handleAddCustomer}>Add Customer</button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default CustomersPage;
