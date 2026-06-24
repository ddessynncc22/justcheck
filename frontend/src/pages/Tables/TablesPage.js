import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { tableAPI } from '../../api/axios';
import { toast } from 'react-toastify';
import Sidebar from '../../components/common/Sidebar';
import TableOrderModal from './TableOrderModal';

const statusColors = {
  available: 'success',
  occupied: 'warning',
  reserved: 'info',
  cleaning: 'default',
  maintenance: 'danger',
};

const statusLabels = {
  available: 'Available',
  occupied: 'Occupied',
  reserved: 'Reserved',
  cleaning: 'Cleaning',
  maintenance: 'Maintenance',
};

const TablesPage = () => {
  const { user } = useAuth();
  const canManage = ['owner', 'manager'].includes(user?.role);
  const isOwner = user?.role === 'owner';
  const [tables, setTables] = useState([]);
  const [orderTable, setOrderTable] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [showMergeModal, setShowMergeModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [editingTable, setEditingTable] = useState(null);
  const [form, setForm] = useState({ number: '', capacity: 4, section: 'Main', status: 'available' });
  const [bulkForm, setBulkForm] = useState({ prefix: 'T', start: 1, end: 10, capacity: 4, section: 'Main' });
  const [mergeIds, setMergeIds] = useState([]);
  const [transferFrom, setTransferFrom] = useState('');
  const [transferTo, setTransferTo] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [bulkDeleteMode, setBulkDeleteMode] = useState(false);
  const [bulkDeleteIds, setBulkDeleteIds] = useState([]);
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);

  useEffect(() => { fetchTables(); }, []);

  const fetchTables = async () => {
    try { const res = await tableAPI.getTables(); const data = res.data.data; data.sort((a, b) => { const numA = parseInt(a.number.match(/\d+/)?.[0] || 0, 10); const numB = parseInt(b.number.match(/\d+/)?.[0] || 0, 10); return numA - numB; }); setTables(data); }
    catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const getFilteredTables = () => {
    if (filter === 'all') return tables;
    return tables.filter(t => t.status === filter);
  };

  const openCreate = () => {
    setEditingTable(null);
    setForm({ number: '', capacity: 4, section: 'Main', status: 'available' });
    setShowModal(true);
  };

  const openEdit = (table) => {
    setEditingTable(table);
    setForm({ number: table.number, capacity: table.capacity, section: table.section || 'Main', status: table.status });
    setShowModal(true);
  };

  const handleSave = async () => {
    try {
      if (editingTable) {
        await tableAPI.updateTable(editingTable._id, form);
        toast.success('Table updated');
      } else {
        await tableAPI.createTable(form);
        toast.success('Table created');
      }
      setShowModal(false);
      fetchTables();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to save'); }
  };

  const handleDelete = async (id) => {
    try { await tableAPI.deleteTable(id); toast.success('Table deleted'); setDeleteTarget(null); fetchTables(); }
    catch (err) { toast.error('Failed to delete'); setDeleteTarget(null); }
  };

  const handleMerge = async () => {
    if (mergeIds.length < 2) return toast.error('Select at least 2 tables');
    try { await tableAPI.mergeTables({ tableIds: mergeIds }); toast.success('Tables merged'); setShowMergeModal(false); setMergeIds([]); fetchTables(); }
    catch (err) { toast.error('Failed to merge'); }
  };

  const handleTransfer = async () => {
    if (!transferFrom || !transferTo) return toast.error('Select both tables');
    try { await tableAPI.transferTable({ fromTableId: transferFrom, toTableId: transferTo }); toast.success('Order transferred'); setShowTransferModal(false); setTransferFrom(''); setTransferTo(''); fetchTables(); }
    catch (err) { toast.error('Failed to transfer'); }
  };

  const handleBulkCreate = async () => {
    try {
      await tableAPI.bulkCreate(bulkForm);
      toast.success(`Tables ${bulkForm.prefix}${bulkForm.start} to ${bulkForm.prefix}${bulkForm.end} created`);
      setShowBulkModal(false);
      fetchTables();
    } catch (err) { toast.error('Failed to create tables'); }
  };

  const sections = [...new Set(tables.map(t => t.section).filter(Boolean))];

  const counts = {
    total: tables.length,
    available: tables.filter(t => t.status === 'available').length,
    occupied: tables.filter(t => t.status === 'occupied').length,
    reserved: tables.filter(t => t.status === 'reserved').length,
  };

  if (loading) return <div className="app-layout"><Sidebar /><main className="main-content"><div className="spinner" /></main></div>;

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div className="topbar">
          <h2>Tables</h2>
          <div className="flex-center gap-8">
            {canManage && (
              <>
                <button className="btn btn-sm btn-ghost" onClick={() => setShowMergeModal(true)}>Merge</button>
                <button className="btn btn-sm btn-ghost" onClick={() => setShowTransferModal(true)}>Transfer</button>
                <button className="btn btn-sm btn-ghost" onClick={() => setShowBulkModal(true)}>Bulk</button>
                <button className={`btn btn-sm ${bulkDeleteMode ? 'btn-danger' : 'btn-ghost'}`}
                  onClick={() => { setBulkDeleteMode(!bulkDeleteMode); setBulkDeleteIds([]); }}>
                  {bulkDeleteMode ? 'Cancel' : 'Delete'}
                </button>
                <button className="btn btn-sm btn-primary" onClick={openCreate}>+ Add Table</button>
              </>
            )}
          </div>
        </div>
        <div className="page-content">
          <div className="grid grid-3" style={{ marginBottom: 24 }}>
            <div className="stat-card card">
              <div className="stat-icon" style={{ background: 'var(--primary-light)' }}>🪑</div>
              <div className="stat-value">{counts.total}</div>
              <div className="stat-label">Total Tables</div>
            </div>
            <div className="stat-card card">
              <div className="stat-icon" style={{ background: 'var(--success-light)' }}>✅</div>
              <div className="stat-value">{counts.available}</div>
              <div className="stat-label">Available</div>
            </div>
            <div className="stat-card card">
              <div className="stat-icon" style={{ background: 'var(--warning-light)' }}>🔄</div>
              <div className="stat-value">{counts.occupied}</div>
              <div className="stat-label">Occupied</div>
            </div>
          </div>

          <div className="toolbar">
            <div className="chip-group">
              <button className={`chip ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>All ({counts.total})</button>
              <button className={`chip ${filter === 'available' ? 'active' : ''}`} onClick={() => setFilter('available')}>Available ({counts.available})</button>
              <button className={`chip ${filter === 'occupied' ? 'active' : ''}`} onClick={() => setFilter('occupied')}>Occupied ({counts.occupied})</button>
              <button className={`chip ${filter === 'reserved' ? 'active' : ''}`} onClick={() => setFilter('reserved')}>Reserved</button>
              <button className={`chip ${filter === 'cleaning' ? 'active' : ''}`} onClick={() => setFilter('cleaning')}>Cleaning</button>
            </div>
          </div>

          {sections.length > 0 && sections.map(section => {
            const sectionTables = getFilteredTables().filter(t => t.section === section);
            if (sectionTables.length === 0) return null;
            return (
              <div key={section} className="section">
                <div className="section-title">{section}</div>
                <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }}>
                  {sectionTables.map(table => {
                    const isClickable = table.status === 'available' || table.status === 'reserved' || table.status === 'occupied';
                    const statusColor = statusColors[table.status];
                    return (
                      <div key={table._id} className="card" style={{
                        cursor: isClickable && !bulkDeleteMode ? 'pointer' : 'default',
                        padding: 0, overflow: 'hidden', position: 'relative',
                        border: table.status === 'occupied' ? '2px solid var(--warning)' : table.status === 'reserved' ? '2px solid var(--info)' : undefined,
                        outline: bulkDeleteMode && bulkDeleteIds.includes(table._id) ? '3px solid var(--danger)' : undefined,
                      }}
                        onClick={() => { if (bulkDeleteMode) { setBulkDeleteIds(prev => prev.includes(table._id) ? prev.filter(id => id !== table._id) : [...prev, table._id]); } else if (isClickable) { setOrderTable(table); } }}>
                        <div style={{
                          padding: '20px 20px 16px',
                          background: table.status === 'occupied' ? 'var(--warning-light)' : table.status === 'reserved' ? 'var(--info-light)' : 'white',
                          borderBottom: '1px solid var(--border)',
                        }}>
                          <div className="flex-between" style={{ marginBottom: 2 }}>
                            {bulkDeleteMode && (
                              <input type="checkbox" checked={bulkDeleteIds.includes(table._id)}
                                onChange={e => { e.stopPropagation(); setBulkDeleteIds(prev => prev.includes(table._id) ? prev.filter(id => id !== table._id) : [...prev, table._id]); }}
                                style={{ width: 18, height: 18, marginRight: 8, accentColor: 'var(--danger)', cursor: 'pointer' }} />
                            )}
                            <span style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.02em' }}>{table.number}</span>
                            <span className={`badge badge-${statusColor}`}>{statusLabels[table.status]}</span>
                          </div>
                          <div style={{ fontSize: 14, color: 'var(--text-muted)', marginTop: 4 }}>
                            {table.capacity} seats
                          </div>
                        </div>
                        <div style={{ padding: '14px 20px' }}>
                          {table.status === 'available' && (
                            <span style={{ color: 'var(--primary)', fontSize: 13, fontWeight: 500 }}>+ New Order</span>
                          )}
                          {table.status === 'occupied' && (
                            <span style={{ color: 'var(--warning)', fontSize: 13, fontWeight: 500 }}>Active order · Tap to manage</span>
                          )}
                          {table.status === 'reserved' && (
                            <span style={{ color: 'var(--info)', fontSize: 13, fontWeight: 500 }}>Reserved</span>
                          )}
                          {table.status === 'cleaning' && (
                            <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>Being cleaned</span>
                          )}
                          {table.status === 'maintenance' && (
                            <span style={{ color: 'var(--danger)', fontSize: 13 }}>Under maintenance</span>
                          )}
                          {isOwner && !bulkDeleteMode && (
                            <button
                              onClick={e => { e.stopPropagation(); openEdit(table); }}
                              style={{
                                position: 'absolute', bottom: 14, right: 20, zIndex: 2,
                                padding: '5px 11px', fontSize: 11.5, fontWeight: 600,
                                color: 'var(--text-secondary)', background: 'white',
                                border: '1px solid var(--border)', borderRadius: 6,
                                cursor: 'pointer', transition: 'all 0.15s',
                                display: 'flex', alignItems: 'center', gap: 4,
                                boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
                                opacity: 0, pointerEvents: 'none',
                              }}
                              className="edit-table-btn"
                              onMouseEnter={e => { e.currentTarget.style.background = 'var(--primary)'; e.currentTarget.style.color = 'white'; e.currentTarget.style.borderColor = 'var(--primary)'; }}
                              onMouseLeave={e => { e.currentTarget.style.background = 'white'; e.currentTarget.style.color = 'var(--text-secondary)'; e.currentTarget.style.borderColor = 'var(--border)'; }}>
                              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>
                              Edit
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {bulkDeleteMode && bulkDeleteIds.length > 0 && (
            <div style={{ position: 'sticky', bottom: 0, background: 'white', borderTop: '2px solid var(--danger)', padding: '12px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 -4px 16px rgba(0,0,0,0.1)', zIndex: 10 }}>
              <span style={{ fontSize: 14, fontWeight: 600 }}>{bulkDeleteIds.length} table(s) selected</span>
              <button className="btn btn-danger" style={{ padding: '10px 24px', fontSize: 14 }}
                onClick={() => setShowBulkDeleteConfirm(true)}>
                Delete Selected
              </button>
            </div>
          )}

          {getFilteredTables().length === 0 && (
            <div className="empty-state">
              <div className="empty-icon">🪑</div>
              <h3>No tables found</h3>
              <p>{filter === 'all' ? 'Create your first table to get started.' : `No tables with status "${filter}".`}</p>
              {filter === 'all' && <button className="btn btn-primary mt-16" onClick={openCreate}>Create Table</button>}
            </div>
          )}
        </div>

        {orderTable && (
          <TableOrderModal
            table={orderTable}
            onClose={() => setOrderTable(null)}
            onOrderPlaced={() => fetchTables()}
          />
        )}

        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">{editingTable ? 'Edit Table' : 'Add Table'}</h3>
                <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
              </div>
              <div className="form-group">
                <label>Table Number</label>
                <input value={form.number} onChange={e => setForm({...form, number: e.target.value.toUpperCase()})} placeholder="e.g. A1" />
              </div>
              <div className="grid grid-2" style={{ gap: 12 }}>
                <div className="form-group">
                  <label>Capacity</label>
                  <input type="number" value={form.capacity} onChange={e => setForm({...form, capacity: Number(e.target.value)})} min={1} />
                </div>
                <div className="form-group">
                  <label>Section</label>
                  <select value={form.section} onChange={e => setForm({...form, section: e.target.value})}>
                    <option value="Main">Main</option>
                    <option value="Outdoor">Outdoor</option>
                    <option value="VIP">VIP</option>
                    <option value="Balcony">Balcony</option>
                    <option value="Indoor">Indoor</option>
                  </select>
                </div>
              </div>
              {editingTable && (
                <div className="form-group">
                  <label>Status</label>
                  <select value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
                    <option value="available">Available</option>
                    <option value="occupied">Occupied</option>
                    <option value="reserved">Reserved</option>
                    <option value="cleaning">Cleaning</option>
                    <option value="maintenance">Maintenance</option>
                  </select>
                </div>
              )}
              <div className="flex gap-12 mt-16">
                <button className="btn btn-ghost" style={{ flex: 1, justifyContent: 'center', padding: 12 }} onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button className="btn btn-primary" style={{ flex: 1, justifyContent: 'center', padding: 12 }} onClick={handleSave}>
                  {editingTable ? 'Update Table' : 'Create Table'}
                </button>
              </div>
            </div>
          </div>
        )}

        {showMergeModal && (
          <div className="modal-overlay" onClick={() => setShowMergeModal(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header"><h3 className="modal-title">Merge Tables</h3><button className="modal-close" onClick={() => setShowMergeModal(false)}>✕</button></div>
              <p style={{ fontSize: 13, color: '#64748b', marginBottom: 12 }}>Select tables to merge (combine into a single occupied space)</p>
              {tables.filter(t => t.status === 'available' || t.status === 'occupied').map(t => (
                <label key={t._id} className="checkbox-label" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 0', borderBottom: '1px solid #f1f5f9' }}>
                  <input type="checkbox" checked={mergeIds.includes(t._id)} onChange={e => {
                    if (e.target.checked) setMergeIds([...mergeIds, t._id]);
                    else setMergeIds(mergeIds.filter(id => id !== t._id));
                  }} />
                  <span style={{ fontWeight: 500 }}>Table {t.number}</span>
                  <span className={`badge badge-${t.status === 'available' ? 'success' : 'warning'}`} style={{ marginLeft: 'auto' }}>{t.status}</span>
                </label>
              ))}
              <button className="btn btn-primary mt-16" style={{ width: '100%', justifyContent: 'center' }} onClick={handleMerge} disabled={mergeIds.length < 2}>Merge {mergeIds.length} Tables</button>
            </div>
          </div>
        )}

        {showTransferModal && (
          <div className="modal-overlay" onClick={() => setShowTransferModal(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header"><h3 className="modal-title">Transfer Order</h3><button className="modal-close" onClick={() => setShowTransferModal(false)}>✕</button></div>
              <p style={{ fontSize: 13, color: '#64748b', marginBottom: 12 }}>Move an active order from one table to another</p>
              <div className="form-group"><label>From Table (with active order)</label><select value={transferFrom} onChange={e => setTransferFrom(e.target.value)}><option value="">Select</option>{tables.filter(t => t.status === 'occupied').map(t => <option key={t._id} value={t._id}>Table {t.number}</option>)}</select></div>
              <div className="form-group"><label>To Table (available)</label><select value={transferTo} onChange={e => setTransferTo(e.target.value)}><option value="">Select</option>{tables.filter(t => t.status === 'available').map(t => <option key={t._id} value={t._id}>Table {t.number}</option>)}</select></div>
              <button className="btn btn-primary mt-16" style={{ width: '100%', justifyContent: 'center' }} onClick={handleTransfer} disabled={!transferFrom || !transferTo}>Transfer Order</button>
            </div>
          </div>
        )}

        {deleteTarget && (
          <div className="modal-overlay" onClick={() => setDeleteTarget(null)}>
            <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 400 }}>
              <div className="modal-header">
                <h3 className="modal-title">Delete Table {deleteTarget.number}?</h3>
                <button className="modal-close" onClick={() => setDeleteTarget(null)}>✕</button>
              </div>
              <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6, margin: '8px 0 16px' }}>
                This will permanently delete <strong>Table {deleteTarget.number}</strong>{deleteTarget.status === 'occupied' ? ' which has an active order.' : '.'} This action cannot be undone.
              </p>
              <div className="flex gap-12">
                <button className="btn btn-ghost" style={{ flex: 1, justifyContent: 'center', padding: 12 }}
                  onClick={() => setDeleteTarget(null)}>
                  Cancel
                </button>
                <button className="btn btn-danger" style={{ flex: 1, justifyContent: 'center', padding: 12 }}
                  onClick={() => handleDelete(deleteTarget._id)}>
                  Delete Table
                </button>
              </div>
            </div>
          </div>
        )}

        {showBulkDeleteConfirm && (
          <div className="modal-overlay" onClick={() => setShowBulkDeleteConfirm(false)}>
            <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 420 }}>
              <div className="modal-header">
                <h3 className="modal-title">Delete {bulkDeleteIds.length} table(s)?</h3>
                <button className="modal-close" onClick={() => setShowBulkDeleteConfirm(false)}>✕</button>
              </div>
              <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6, margin: '8px 0 16px' }}>
                This will permanently delete the following tables. This action cannot be undone.
              </p>
              <div style={{ marginBottom: 16, maxHeight: 200, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '4px 12px' }}>
                {tables.filter(t => bulkDeleteIds.includes(t._id)).map(t => (
                  <div key={t._id} style={{ padding: '6px 0', fontSize: 14, borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between' }}>
                    <span>Table {t.number}</span>
                    <span className={`badge badge-${statusColors[t.status]}`} style={{ fontSize: 11 }}>{statusLabels[t.status]}</span>
                  </div>
                ))}
              </div>
              <div className="flex gap-12">
                <button className="btn btn-ghost" style={{ flex: 1, justifyContent: 'center', padding: 12 }}
                  onClick={() => setShowBulkDeleteConfirm(false)}>
                  Cancel
                </button>
                <button className="btn btn-danger" style={{ flex: 1, justifyContent: 'center', padding: 12 }}
                  onClick={async () => {
                    try {
                      await tableAPI.bulkDelete(bulkDeleteIds);
                      toast.success(`${bulkDeleteIds.length} table(s) deleted`);
                      setShowBulkDeleteConfirm(false);
                      setBulkDeleteMode(false);
                      setBulkDeleteIds([]);
                      fetchTables();
                    } catch (err) {
                      toast.error('Failed to delete tables');
                    }
                  }}>
                  Delete {bulkDeleteIds.length} Tables
                </button>
              </div>
            </div>
          </div>
        )}

        {showBulkModal && (
          <div className="modal-overlay" onClick={() => setShowBulkModal(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">Bulk Create Tables</h3>
                <button className="modal-close" onClick={() => setShowBulkModal(false)}>✕</button>
              </div>
              <div className="grid grid-2" style={{ gap: 12 }}>
                <div className="form-group">
                  <label>Prefix</label>
                  <input value={bulkForm.prefix} onChange={e => setBulkForm({...bulkForm, prefix: e.target.value})} placeholder="T" />
                </div>
                <div className="form-group">
                  <label>Section</label>
                  <select value={bulkForm.section} onChange={e => setBulkForm({...bulkForm, section: e.target.value})}>
                    <option value="Main">Main</option>
                    <option value="Outdoor">Outdoor</option>
                    <option value="VIP">VIP</option>
                    <option value="Balcony">Balcony</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-2" style={{ gap: 12 }}>
                <div className="form-group">
                  <label>Start Number</label>
                  <input type="number" value={bulkForm.start} onChange={e => setBulkForm({...bulkForm, start: Number(e.target.value)})} min={1} />
                </div>
                <div className="form-group">
                  <label>End Number</label>
                  <input type="number" value={bulkForm.end} onChange={e => setBulkForm({...bulkForm, end: Number(e.target.value)})} min={1} />
                </div>
              </div>
              <div className="form-group">
                <label>Capacity (all tables)</label>
                <input type="number" value={bulkForm.capacity} onChange={e => setBulkForm({...bulkForm, capacity: Number(e.target.value)})} min={1} />
              </div>
              <p className="text-sm text-muted mb-16">Will create {bulkForm.end - bulkForm.start + 1} tables: {bulkForm.prefix}{bulkForm.start} to {bulkForm.prefix}{bulkForm.end}</p>
              <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={handleBulkCreate}>
                Create {bulkForm.end - bulkForm.start + 1} Tables
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default TablesPage;
