import React, { useState, useEffect } from 'react';
import { branchAPI } from '../../api/axios';
import { toast } from 'react-toastify';
import Sidebar from '../../components/common/Sidebar';

const days = ['monday','tuesday','wednesday','thursday','friday','saturday','sunday'];
const dayLabels = {monday:'Mon',tuesday:'Tue',wednesday:'Wed',thursday:'Thu',friday:'Fri',saturday:'Sat',sunday:'Sun'};

const BranchesPage = () => {
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', contactPhone: '', contactEmail: '', address: { street: '', city: '', state: '', zip: '' }, manager: '', isActive: true, hasOwnMenu: false, hasOwnInventory: false, openingHours: days.map(d => ({ day: d, open: '09:00', close: '22:00', isClosed: false })) });

  useEffect(() => { fetchBranches(); }, []);

  const fetchBranches = async () => {
    try { const res = await branchAPI.getBranches(); setBranches(res.data.data); }
    catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', contactPhone: '', contactEmail: '', address: { street: '', city: '', state: '', zip: '' }, manager: '', isActive: true, hasOwnMenu: false, hasOwnInventory: false, openingHours: days.map(d => ({ day: d, open: '09:00', close: '22:00', isClosed: false })) });
    setShowModal(true);
  };

  const openEdit = (b) => {
    setEditing(b);
    setForm({
      name: b.name, contactPhone: b.contactPhone || '', contactEmail: b.contactEmail || '',
      address: b.address || { street: '', city: '', state: '', zip: '' },
      manager: b.manager?._id || '', isActive: b.isActive,
      hasOwnMenu: b.hasOwnMenu, hasOwnInventory: b.hasOwnInventory,
      openingHours: days.map(d => {
        const h = b.openingHours?.find(o => o.day === d);
        return h || { day: d, open: '09:00', close: '22:00', isClosed: false };
      }),
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    try {
      if (editing) { await branchAPI.updateBranch(editing._id, form); toast.success('Branch updated'); }
      else { await branchAPI.createBranch(form); toast.success('Branch created'); }
      setShowModal(false); fetchBranches();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to save'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this branch?')) return;
    try { await branchAPI.deleteBranch(id); toast.success('Branch deleted'); fetchBranches(); }
    catch (err) { toast.error('Failed to delete'); }
  };

  const updateHour = (idx, field, val) => {
    const hrs = [...form.openingHours];
    hrs[idx] = { ...hrs[idx], [field]: val };
    setForm({ ...form, openingHours: hrs });
  };

  if (loading) return <div className="app-layout"><Sidebar /><main className="main-content"><div className="spinner" /></main></div>;

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div className="topbar">
          <h2>Branches</h2>
          <button className="btn btn-primary" onClick={openCreate}>+ Add Branch</button>
        </div>
        <div className="page-content">
          {branches.length === 0 ? (
            <div className="empty-state">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1.5"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>
              <h3>No branches</h3>
              <p>Add your first branch to get started.</p>
            </div>
          ) : (
            <div className="grid grid-3" style={{ gap: 16 }}>
              {branches.map(b => (
                <div key={b._id} className="card" style={{ padding: 0, overflow: 'hidden' }}>
                  <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-light)' }}>
                    <div className="flex-between" style={{ marginBottom: 8 }}>
                      <h3 className="font-semibold" style={{ fontSize: 16, margin: 0 }}>{b.name}</h3>
                      <span className={`badge badge-${b.isActive ? 'success' : 'danger'}`}>{b.isActive ? 'Active' : 'Inactive'}</span>
                    </div>
                    <div className="flex-center" style={{ gap: 6, flexWrap: 'wrap' }}>
                      {b.hasOwnMenu && <span className="badge badge-info">Own Menu</span>}
                      {b.hasOwnInventory && <span className="badge badge-info">Own Inventory</span>}
                    </div>
                  </div>
                  <div style={{ padding: '12px 20px' }}>
                    {b.manager?.name && (
                      <div className="flex-center" style={{ gap: 8, marginBottom: 8 }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
                        <span className="text-sm" style={{ color: 'var(--text)' }}>{b.manager.name}</span>
                      </div>
                    )}
                    {b.address?.city && (
                      <div className="flex-center" style={{ gap: 8, marginBottom: 8 }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></svg>
                        <span className="text-sm" style={{ color: 'var(--text)' }}>{[b.address.street, b.address.city, b.address.state].filter(Boolean).join(', ')}</span>
                      </div>
                    )}
                    {b.contactPhone && (
                      <div className="flex-center" style={{ gap: 8, marginBottom: 8 }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
                        <span className="text-sm" style={{ color: 'var(--text)' }}>{b.contactPhone}</span>
                      </div>
                    )}
                    {b.contactEmail && (
                      <div className="flex-center" style={{ gap: 8, marginBottom: 8 }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" /></svg>
                        <span className="text-sm" style={{ color: 'var(--text)' }}>{b.contactEmail}</span>
                      </div>
                    )}
                    {b.openingHours?.length > 0 && (
                      <div className="chip-group" style={{ marginTop: 8 }}>
                        {b.openingHours.filter(h => !h.isClosed).map(h => (
                          <span key={h.day} className="chip">{dayLabels[h.day]} {h.open}-{h.close}</span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border-light)', display: 'flex', gap: 8 }}>
                    <button className="btn btn-sm btn-outline" style={{ flex: 1 }} onClick={() => openEdit(b)}>Edit</button>
                    <button className="btn btn-sm btn-ghost" style={{ color: 'var(--danger)', flex: 1 }} onClick={() => handleDelete(b._id)}>Delete</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal" style={{ maxWidth: 640 }} onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">{editing ? 'Edit Branch' : 'Add Branch'}</h3>
                <button className="modal-close" onClick={() => setShowModal(false)}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                </button>
              </div>
              <div style={{ padding: 24 }}>
                <div className="grid grid-2" style={{ gap: 16 }}>
                  <div className="form-group">
                    <label>Branch Name</label>
                    <input value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="Main Branch" />
                  </div>
                  <div className="form-group">
                    <label>Manager</label>
                    <input value={form.manager} onChange={e => setForm({...form, manager: e.target.value})} placeholder="Manager user ID" />
                  </div>
                  <div className="form-group">
                    <label>Phone</label>
                    <input value={form.contactPhone} onChange={e => setForm({...form, contactPhone: e.target.value})} placeholder="+977-98..." />
                  </div>
                  <div className="form-group">
                    <label>Email</label>
                    <input type="email" value={form.contactEmail} onChange={e => setForm({...form, contactEmail: e.target.value})} placeholder="branch@cafe.com" />
                  </div>
                </div>
                <h4 className="section-title" style={{ marginTop: 24 }}>Address</h4>
                <div className="grid grid-2" style={{ gap: 16 }}>
                  <div className="form-group" style={{ gridColumn: '1/-1' }}>
                    <label>Street</label>
                    <input value={form.address.street} onChange={e => setForm({...form, address: {...form.address, street: e.target.value}})} placeholder="Street address" />
                  </div>
                  <div className="form-group">
                    <label>City</label>
                    <input value={form.address.city} onChange={e => setForm({...form, address: {...form.address, city: e.target.value}})} placeholder="Kathmandu" />
                  </div>
                  <div className="form-group">
                    <label>State</label>
                    <input value={form.address.state} onChange={e => setForm({...form, address: {...form.address, state: e.target.value}})} placeholder="Bagmati" />
                  </div>
                  <div className="form-group" style={{ gridColumn: '1/-1' }}>
                    <label>ZIP</label>
                    <input value={form.address.zip} onChange={e => setForm({...form, address: {...form.address, zip: e.target.value}})} placeholder="44600" />
                  </div>
                </div>
                <h4 className="section-title" style={{ marginTop: 24 }}>Features</h4>
                <div className="flex-center" style={{ gap: 24, marginBottom: 16 }}>
                  <label className="checkbox-label">
                    <input type="checkbox" checked={form.hasOwnMenu} onChange={e => setForm({...form, hasOwnMenu: e.target.checked})} />
                    Has own menu
                  </label>
                  <label className="checkbox-label">
                    <input type="checkbox" checked={form.hasOwnInventory} onChange={e => setForm({...form, hasOwnInventory: e.target.checked})} />
                    Has own inventory
                  </label>
                </div>
                <h4 className="section-title" style={{ marginTop: 24 }}>Opening Hours</h4>
                <div className="grid grid-3" style={{ gap: 8 }}>
                  {form.openingHours.map((h, i) => (
                    <div key={h.day} style={{
                      padding: 12, border: '1px solid var(--border)', borderRadius: 'var(--radius)',
                      background: h.isClosed ? 'var(--bg)' : 'var(--bg-card)',
                    }}>
                      <label style={{ fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                        <input type="checkbox" checked={!h.isClosed} onChange={e => updateHour(i, 'isClosed', !e.target.checked)} />
                        {dayLabels[h.day]}
                      </label>
                      {!h.isClosed ? (
                        <div className="flex-center" style={{ gap: 4 }}>
                          <input type="time" value={h.open} onChange={e => updateHour(i, 'open', e.target.value)}
                            style={{ width: '100%', padding: '4px 6px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', fontSize: 12, background: 'var(--bg)' }} />
                          <span className="text-muted">-</span>
                          <input type="time" value={h.close} onChange={e => updateHour(i, 'close', e.target.value)}
                            style={{ width: '100%', padding: '4px 6px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', fontSize: 12, background: 'var(--bg)' }} />
                        </div>
                      ) : (
                        <div className="text-sm text-muted" style={{ textAlign: 'center' }}>Closed</div>
                      )}
                    </div>
                  ))}
                </div>
                <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: 12, marginTop: 24 }} onClick={handleSave}>
                  {editing ? 'Update' : 'Create'} Branch
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default BranchesPage;
