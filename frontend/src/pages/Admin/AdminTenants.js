import React, { useState, useEffect } from 'react';
import { tenantAPI, billingAPI } from '../../api/axios';
import { toast } from 'react-toastify';
import Sidebar from '../../components/common/Sidebar';

const emptyForm = { cafeName: '', subdomain: '', ownerName: '', ownerEmail: '', ownerPhone: '', ownerPassword: '', planId: '' };
const emptyEditForm = { name: '', contactEmail: '', contactPhone: '', planId: '', status: 'active' };

const AdminTenants = () => {
  const [tenants, setTenants] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingTenant, setEditingTenant] = useState(null);
  const [confirmModal, setConfirmModal] = useState({ show: false, action: null, id: null, message: '' });
  const [form, setForm] = useState(emptyForm);
  const [editForm, setEditForm] = useState(emptyEditForm);

  useEffect(() => {
    Promise.all([fetchTenants(), billingAPI.getPlans()])
      .then(([_, plansRes]) => setPlans(plansRes.data.data))
      .catch(console.error);
  }, []);

  const fetchTenants = async () => {
    try { const res = await tenantAPI.getAll(); setTenants((res.data.data || []).filter(t => t.status !== 'deleted')); }
    catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleSuspend = (id) => setConfirmModal({ show: true, action: 'suspend', id, message: 'Are you sure you want to suspend this tenant? They will lose access to their account.' });
  const handleActivate = async (id) => { try { await tenantAPI.activateTenant(id); toast.success('Tenant activated'); fetchTenants(); } catch (err) { toast.error('Failed'); } };
  const handleDelete = (id) => setConfirmModal({ show: true, action: 'delete', id, message: 'Are you sure you want to permanently delete this tenant? This action cannot be undone.' });

  const openEdit = async (id) => {
    try {
      const res = await tenantAPI.getTenant(id);
      const t = res.data.data;
      setEditingTenant(t);
      setEditForm({
        name: t.name || '',
        contactEmail: t.contactEmail || '',
        contactPhone: t.contactPhone || '',
        planId: t.plan?._id || '',
        status: t.status || 'active',
      });
      setShowEditModal(true);
    } catch (err) {
      toast.error('Failed to load tenant');
    }
  };

  const handleEditSave = async () => {
    try {
      await tenantAPI.adminUpdateTenant(editingTenant._id, {
        name: editForm.name,
        contactEmail: editForm.contactEmail,
        contactPhone: editForm.contactPhone,
        plan: editForm.planId || undefined,
        status: editForm.status,
      });
      toast.success('Tenant updated');
      setShowEditModal(false);
      setEditingTenant(null);
      fetchTenants();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update tenant');
    }
  };

  const executeConfirm = async () => {
    const { action, id } = confirmModal;
    try {
      if (action === 'suspend') { await tenantAPI.suspendTenant(id); toast.success('Tenant suspended'); }
      if (action === 'delete') { await tenantAPI.deleteTenant(id); toast.success('Tenant deleted'); }
      fetchTenants();
    } catch (err) { toast.error('Failed'); }
    setConfirmModal({ show: false, action: null, id: null, message: '' });
  };

  const handleCreate = async () => {
    try {
      const res = await tenantAPI.createTenant(form);
      toast.success(`Tenant "${res.data.data.tenant.name}" created`);
      setShowModal(false);
      setForm(emptyForm);
      fetchTenants();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to create tenant'); }
  };

  if (loading) return <div className="app-layout"><Sidebar /><main className="main-content"><div className="spinner" /></main></div>;

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div className="topbar">
          <div>
            <h2>Tenants</h2>
            <p className="text-muted text-sm mt-2">Manage all registered cafe tenants</p>
          </div>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>Create Tenant</button>
        </div>
        <div className="page-content">
          {tenants.length === 0 ? (
            <div className="card">
              <div className="empty-state"><h3>No tenants</h3><p>Create your first tenant to get started.</p></div>
            </div>
          ) : (
            <div className="card" style={{ padding: 0 }}>
              <div className="table-wrapper">
                <table>
                  <thead><tr><th>Cafe</th><th>Subdomain</th><th>Owner</th><th>Plan</th><th>Status</th><th>Joined</th><th className="text-right">Actions</th></tr></thead>
                  <tbody>
                    {tenants.map(t => (
                      <tr key={t._id}>
                        <td className="font-medium">{t.name}</td>
                        <td className="text-muted">{t.subdomain}.cafesaas.com</td>
                        <td>{t.contactEmail}</td>
                        <td>{t.plan?.name || <span className="text-muted">--</span>}</td>
                        <td><span className={`badge badge-${t.status === 'active' ? 'success' : t.status === 'trial' ? 'info' : t.status === 'suspended' ? 'danger' : 'default'}`}>{t.status}</span></td>
                        <td className="text-sm text-muted">{new Date(t.createdAt).toLocaleDateString()}</td>
                        <td><div className="flex-center gap-4" style={{ justifyContent: 'flex-end' }}>
                          <button className="btn btn-sm btn-ghost" onClick={() => openEdit(t._id)}>Edit</button>
                          {t.status === 'suspended' ? (
                            <button className="btn btn-sm btn-success" onClick={() => handleActivate(t._id)}>Activate</button>
                          ) : (
                            <button className="btn btn-sm btn-warning" onClick={() => handleSuspend(t._id)}>Suspend</button>
                          )}
                          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(t._id)}>Delete</button>
                        </div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 600 }}>
              <div className="modal-header">
                <h3 className="modal-title">Create New Tenant</h3>
                <button className="modal-close" onClick={() => setShowModal(false)}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              </div>
              <div className="grid grid-2 gap-12">
                <div className="form-group"><label>Cafe Name</label><input value={form.cafeName} onChange={e => setForm({...form, cafeName: e.target.value})} placeholder="My Cafe" /></div>
                <div className="form-group">
                  <label>Subdomain</label>
                  <div className="input-group">
                    <input value={form.subdomain} onChange={e => setForm({...form, subdomain: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '')})} placeholder="my-cafe" style={{ borderRight: 'none', borderTopRightRadius: 0, borderBottomRightRadius: 0 }} />
                    <span className="input-suffix">.cafesaas.com</span>
                  </div>
                </div>
              </div>
              <div className="section-title" style={{ marginTop: 8 }}>Owner Account</div>
              <div className="grid grid-2 gap-12">
                <div className="form-group"><label>Owner Name</label><input value={form.ownerName} onChange={e => setForm({...form, ownerName: e.target.value})} placeholder="John Doe" /></div>
                <div className="form-group"><label>Owner Email</label><input type="email" value={form.ownerEmail} onChange={e => setForm({...form, ownerEmail: e.target.value})} placeholder="owner@example.com" /></div>
                <div className="form-group"><label>Owner Phone</label><input value={form.ownerPhone} onChange={e => setForm({...form, ownerPhone: e.target.value})} placeholder="+977-98..." /></div>
                <div className="form-group"><label>Owner Password</label><input type="password" value={form.ownerPassword} onChange={e => setForm({...form, ownerPassword: e.target.value})} placeholder="Min 6 characters" minLength={6} /></div>
              </div>
              <div className="form-group"><label>Plan (optional)</label><select value={form.planId} onChange={e => setForm({...form, planId: e.target.value})}><option value="">No plan assigned</option>{plans.filter(p => p.isActive).map(p => <option key={p._id} value={p._id}>{p.name} &mdash; Rs. {p.price}/{p.interval}</option>)}</select></div>
              <button className="btn btn-primary mt-16" style={{ width: '100%', justifyContent: 'center' }} onClick={handleCreate}>Create Tenant</button>
            </div>
          </div>
        )}

        {showEditModal && editingTenant && (
          <div className="modal-overlay" onClick={() => { setShowEditModal(false); setEditingTenant(null); }}>
            <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 500 }}>
              <div className="modal-header">
                <h3 className="modal-title">Edit Tenant</h3>
                <button className="modal-close" onClick={() => { setShowEditModal(false); setEditingTenant(null); }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              </div>
              <div className="grid grid-2 gap-12">
                <div className="form-group"><label>Cafe Name</label><input value={editForm.name} onChange={e => setEditForm({...editForm, name: e.target.value})} /></div>
                <div className="form-group"><label>Contact Email</label><input type="email" value={editForm.contactEmail} onChange={e => setEditForm({...editForm, contactEmail: e.target.value})} /></div>
                <div className="form-group"><label>Contact Phone</label><input value={editForm.contactPhone} onChange={e => setEditForm({...editForm, contactPhone: e.target.value})} /></div>
                <div className="form-group"><label>Status</label><select value={editForm.status} onChange={e => setEditForm({...editForm, status: e.target.value})}><option value="active">Active</option><option value="suspended">Suspended</option><option value="trial">Trial</option></select></div>
              </div>
              <div className="form-group"><label>Plan</label><select value={editForm.planId} onChange={e => setEditForm({...editForm, planId: e.target.value})}><option value="">No plan assigned</option>{plans.filter(p => p.isActive).map(p => <option key={p._id} value={p._id}>{p.name} &mdash; Rs. {p.price}/{p.interval}</option>)}</select></div>
              <div className="flex gap-8" style={{ justifyContent: 'flex-end', marginTop: 16 }}>
                <button className="btn btn-ghost" onClick={() => { setShowEditModal(false); setEditingTenant(null); }}>Cancel</button>
                <button className="btn btn-primary" onClick={handleEditSave}>Save Changes</button>
              </div>
            </div>
          </div>
        )}

        {confirmModal.show && (
          <div className="modal-overlay" onClick={() => setConfirmModal({ show: false, action: null, id: null, message: '' })}>
            <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 420 }}>
              <div className="modal-header">
                <h3 className="modal-title">{confirmModal.action === 'suspend' ? 'Suspend Tenant' : 'Delete Tenant'}</h3>
                <button className="modal-close" onClick={() => setConfirmModal({ show: false, action: null, id: null, message: '' })}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              </div>
              <p style={{ padding: '8px 0 16px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>{confirmModal.message}</p>
              <div className="flex gap-8" style={{ justifyContent: 'flex-end' }}>
                <button className="btn btn-ghost" onClick={() => setConfirmModal({ show: false, action: null, id: null, message: '' })}>Cancel</button>
                <button className={`btn ${confirmModal.action === 'delete' ? 'btn-danger' : 'btn-warning'}`} onClick={executeConfirm}>
                  {confirmModal.action === 'suspend' ? 'Suspend' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminTenants;
