import React, { useState, useEffect } from 'react';
import { billingAPI } from '../../api/axios';
import { toast } from 'react-toastify';
import Sidebar from '../../components/common/Sidebar';

const AdminPlans = () => {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [confirmModal, setConfirmModal] = useState({ show: false, id: null });
  const [editingPlan, setEditingPlan] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', price: '', interval: 'monthly', limits: { maxBranches: 1, maxStaff: 5, maxTables: 20, maxMenuItems: 100 }, features: { inventory: true } });

  useEffect(() => { fetchPlans(); }, []);

  const fetchPlans = async () => {
    try { const res = await billingAPI.getPlans(); setPlans(res.data.data); }
    catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const openCreate = () => { setEditingPlan(null); setForm({ name: '', description: '', price: '', interval: 'monthly', limits: { maxBranches: 1, maxStaff: 5, maxTables: 20, maxMenuItems: 100 }, features: { inventory: true } }); setShowModal(true); };
  const openEdit = (plan) => { setEditingPlan(plan); setForm({ name: plan.name, description: plan.description || '', price: plan.price, interval: plan.interval, limits: plan.limits, features: plan.features }); setShowModal(true); };

  const handleSave = async () => {
    try {
      if (editingPlan) { await billingAPI.updatePlan(editingPlan._id, form); toast.success('Plan updated'); }
      else { await billingAPI.createPlan(form); toast.success('Plan created'); }
      setShowModal(false); fetchPlans();
    } catch (err) { toast.error('Failed to save'); }
  };

  const handleDelete = (id) => setConfirmModal({ show: true, id });

  const executeDelete = async () => {
    try { await billingAPI.deletePlan(confirmModal.id); toast.success('Plan deactivated'); fetchPlans(); }
    catch (err) { toast.error('Failed'); }
    setConfirmModal({ show: false, id: null });
  };

  if (loading) return <div className="app-layout"><Sidebar /><main className="main-content"><div className="spinner" /></main></div>;

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div className="topbar">
          <div>
            <h2>Plans</h2>
            <p className="text-muted text-sm mt-2">Manage subscription plans and pricing</p>
          </div>
          <button className="btn btn-primary" onClick={openCreate}>Create Plan</button>
        </div>
        <div className="page-content">
          {plans.length === 0 ? (
            <div className="card">
              <div className="empty-state"><h3>No plans</h3><p>Create your first subscription plan.</p></div>
            </div>
          ) : (
            <div className="grid grid-3">
              {plans.map(plan => (
                <div key={plan._id} className={`card`} style={{ position: 'relative', display: 'flex', flexDirection: 'column' }}>
                  {!plan.isActive && (
                    <div style={{ position: 'absolute', top: 12, right: 12, background: 'var(--danger)', color: '#fff', fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 'var(--radius-full)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Archived</div>
                  )}
                  <div className="flex-between" style={{ marginBottom: 12 }}>
                    <h3 className="font-bold" style={{ fontSize: 18 }}>{plan.name}</h3>
                    <span className={`badge badge-${plan.isActive ? 'success' : 'danger'}`} style={{ fontSize: 11 }}>{plan.isActive ? 'Active' : 'Inactive'}</span>
                  </div>
                  {plan.description && <p className="text-sm text-muted" style={{ marginBottom: 12 }}>{plan.description}</p>}
                  <div style={{ marginBottom: 16 }}>
                    <span className="font-bold" style={{ fontSize: 28, color: 'var(--primary)' }}>Rs. {plan.price?.toLocaleString()}</span>
                    <span className="text-sm text-muted"> / {plan.interval}</span>
                  </div>
                  <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: 12, marginBottom: 16, flex: 1 }}>
                    <div className="text-xs text-muted font-semibold" style={{ textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 8 }}>Limits</div>
                    <div className="grid grid-2 gap-4">
                      <div className="text-sm"><span className="text-muted">Staff:</span> <span className="font-medium">{plan.limits?.maxStaff}</span></div>
                      <div className="text-sm"><span className="text-muted">Branches:</span> <span className="font-medium">{plan.limits?.maxBranches === 999 ? 'Unlimited' : plan.limits?.maxBranches}</span></div>
                      <div className="text-sm"><span className="text-muted">Tables:</span> <span className="font-medium">{plan.limits?.maxTables === 999 ? 'Unlimited' : plan.limits?.maxTables}</span></div>
                      <div className="text-sm"><span className="text-muted">Menu Items:</span> <span className="font-medium">{plan.limits?.maxMenuItems}</span></div>
                    </div>
                  </div>
                  {plan.features && Object.keys(plan.features).length > 0 && (
                    <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: 12, marginBottom: 16 }}>
                      <div className="text-xs text-muted font-semibold" style={{ textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 8 }}>Features</div>
                      <div className="chip-group">
                        {Object.entries(plan.features).filter(([_, v]) => v).map(([key]) => (
                          <span key={key} className="chip" style={{ background: 'var(--success-light)', color: 'var(--success)', fontSize: 12 }}>{key}</span>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="flex gap-4" style={{ borderTop: '1px solid var(--border-light)', paddingTop: 16, marginTop: 'auto' }}>
                    <button className="btn btn-sm btn-outline" style={{ flex: 1 }} onClick={() => openEdit(plan)}>Edit</button>
                    <button className="btn btn-sm btn-ghost" style={{ flex: 1, color: 'var(--danger)' }} onClick={() => handleDelete(plan._id)}>Deactivate</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 600 }}>
              <div className="modal-header">
                <h3 className="modal-title">{editingPlan ? 'Edit Plan' : 'Create Plan'}</h3>
                <button className="modal-close" onClick={() => setShowModal(false)}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              </div>
              <div className="grid grid-2 gap-12">
                <div className="form-group"><label>Name</label><input value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="Gold Plan" /></div>
                <div className="form-group"><label>Interval</label><select value={form.interval} onChange={e => setForm({...form, interval: e.target.value})}><option value="monthly">Monthly</option><option value="yearly">Yearly</option></select></div>
              </div>
              <div className="form-group"><label>Description</label><textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} rows={2} placeholder="Brief description of this plan" /></div>
              <div className="form-group"><label>Price (Rs.)</label><input type="number" value={form.price} onChange={e => setForm({...form, price: e.target.value})} placeholder="0" /></div>
              <div className="section-title" style={{ marginTop: 0 }}>Limits</div>
              <div className="grid grid-2 gap-12">
                <div className="form-group"><label>Max Staff</label><input type="number" value={form.limits.maxStaff} onChange={e => setForm({...form, limits: {...form.limits, maxStaff: Number(e.target.value)}})} /></div>
                <div className="form-group"><label>Max Branches</label><input type="number" value={form.limits.maxBranches} onChange={e => setForm({...form, limits: {...form.limits, maxBranches: Number(e.target.value)}})} /></div>
                <div className="form-group"><label>Max Tables</label><input type="number" value={form.limits.maxTables} onChange={e => setForm({...form, limits: {...form.limits, maxTables: Number(e.target.value)}})} /></div>
                <div className="form-group"><label>Max Menu Items</label><input type="number" value={form.limits.maxMenuItems} onChange={e => setForm({...form, limits: {...form.limits, maxMenuItems: Number(e.target.value)}})} /></div>
              </div>
              <button className="btn btn-primary mt-8" style={{ width: '100%', justifyContent: 'center' }} onClick={handleSave}>{editingPlan ? 'Update Plan' : 'Create Plan'}</button>
            </div>
          </div>
        )}

        {confirmModal.show && (
          <div className="modal-overlay" onClick={() => setConfirmModal({ show: false, id: null })}>
            <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 420 }}>
              <div className="modal-header">
                <h3 className="modal-title">Deactivate Plan</h3>
                <button className="modal-close" onClick={() => setConfirmModal({ show: false, id: null })}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              </div>
              <p style={{ padding: '8px 0 16px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>Are you sure you want to deactivate this plan? Existing subscribers will not be affected.</p>
              <div className="flex gap-8" style={{ justifyContent: 'flex-end' }}>
                <button className="btn btn-ghost" onClick={() => setConfirmModal({ show: false, id: null })}>Cancel</button>
                <button className="btn btn-danger" onClick={executeDelete}>Deactivate</button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminPlans;
