import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { inventoryAPI, menuAPI } from '../../api/axios';
import { toast } from 'react-toastify';
import Sidebar from '../../components/common/Sidebar';

const InventoryPage = () => {
  const { user } = useAuth();
  const canManage = ['owner', 'manager', 'cashier'].includes(user?.role);
  const canAdjustStock = ['owner', 'manager', 'cashier'].includes(user?.role);
  const [activeTab, setActiveTab] = useState('ingredients');
  const [ingredients, setIngredients] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [movements, setMovements] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('');
  const [form, setForm] = useState({ name: '', category: 'produce', unit: 'kg', currentStock: 0, minimumStock: 0, unitCost: 0 });
  const [recipeForm, setRecipeForm] = useState({ menuItem: '', ingredient: '', quantity: 1, unit: 'g', wastePercent: 0 });
  const [supplierForm, setSupplierForm] = useState({ name: '', contactPerson: '', phone: '', email: '', address: '', paymentTerms: '' });
  const [poForm, setPoForm] = useState({ supplier: '', items: [{ ingredient: '', name: '', quantity: 1, unit: 'kg', unitCost: 0 }], notes: '' });
  const [wastageForm, setWastageForm] = useState({ ingredient: '', quantity: 0, notes: '' });

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    try {
      const [ingRes, recRes, supRes, ordRes, movRes, menuRes] = await Promise.all([
        inventoryAPI.getIngredients(), inventoryAPI.getRecipeMappings(),
        inventoryAPI.getSuppliers(), inventoryAPI.getPurchaseOrders(),
        inventoryAPI.getStockMovements({ limit: 100 }), menuAPI.getItems(),
      ]);
      setIngredients(ingRes.data.data); setRecipes(recRes.data.data);
      setSuppliers(supRes.data.data); setOrders(ordRes.data.data);
      setMovements(movRes.data.data); setMenuItems(menuRes.data.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const filteredIngredients = ingredients.filter(i => {
    if (filterCategory !== 'all' && i.category !== filterCategory) return false;
    if (search && !i.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const categories = [...new Set(ingredients.map(i => i.category))];

  const handleAdjust = async (id, type) => {
    const qty = prompt(`Enter quantity to ${type}:`);
    if (!qty) return;
    try { await inventoryAPI.adjustStock(id, { quantity: Number(qty), type, notes: 'Manual adjustment' }); toast.success('Stock adjusted'); fetchAll(); }
    catch (err) { toast.error('Failed to adjust'); }
  };

  const handleAddIngredient = async () => {
    try { await inventoryAPI.createIngredient(form); toast.success('Ingredient added'); setShowModal(false); fetchAll(); }
    catch (err) { toast.error('Failed to save'); }
  };

  const handleAddRecipe = async () => {
    try { await inventoryAPI.createRecipeMapping(recipeForm); toast.success('Recipe mapping added'); setShowModal(false); fetchAll(); }
    catch (err) { toast.error(err.response?.data?.message || 'Failed to save'); }
  };

  const handleDeleteRecipe = async (id) => {
    if (!window.confirm('Delete this recipe mapping?')) return;
    try { await inventoryAPI.deleteRecipeMapping(id); toast.success('Recipe deleted'); fetchAll(); }
    catch (err) { toast.error('Failed to delete'); }
  };

  const handleAddSupplier = async () => {
    try { await inventoryAPI.createSupplier(supplierForm); toast.success('Supplier added'); setShowModal(false); fetchAll(); }
    catch (err) { toast.error('Failed to save'); }
  };

  const handleCreatePO = async () => {
    try { await inventoryAPI.createPurchaseOrder(poForm); toast.success('Purchase order created'); setShowModal(false); fetchAll(); }
    catch (err) { toast.error(err.response?.data?.message || 'Failed to create'); }
  };

  const handleReceivePO = async (id) => {
    if (!window.confirm('Mark this purchase order as received? This will update stock.')) return;
    try { await inventoryAPI.receivePurchaseOrder(id); toast.success('Order received, stock updated'); fetchAll(); }
    catch (err) { toast.error('Failed to receive'); }
  };

  const handleWastage = async () => {
    try { await inventoryAPI.logWastage(wastageForm); toast.success('Wastage logged'); setShowModal(false); fetchAll(); }
    catch (err) { toast.error(err.response?.data?.message || 'Failed to log wastage'); }
  };

  const addPOItem = () => setPoForm({ ...poForm, items: [...poForm.items, { ingredient: '', name: '', quantity: 1, unit: 'kg', unitCost: 0 }] });
  const removePOItem = (idx) => setPoForm({ ...poForm, items: poForm.items.filter((_, i) => i !== idx) });
  const updatePOItem = (idx, field, val) => {
    const items = [...poForm.items];
    items[idx] = { ...items[idx], [field]: val };
    setPoForm({ ...poForm, items });
  };

  if (loading) return <div className="app-layout"><Sidebar /><main className="main-content"><div className="spinner" /></main></div>;

  const tabList = [
    { key: 'ingredients', label: 'Ingredients' },
    { key: 'recipes', label: 'Recipes' },
    { key: 'suppliers', label: 'Suppliers' },
    { key: 'purchase-orders', label: 'Purchase Orders' },
    { key: 'movements', label: 'Stock History' },
  ];

  const lowStockIngredients = ingredients.filter(i => i.currentStock <= i.minimumStock);

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div className="topbar"><h2>Inventory</h2></div>
        <div className="page-content">
          <div className="tabs">
            {tabList.map(tab => (
              <button key={tab.key} className={`tab ${activeTab === tab.key ? 'active' : ''}`} onClick={() => setActiveTab(tab.key)}>
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'ingredients' && (
            <div>
              {lowStockIngredients.length > 0 && (
                <div className="alert alert-warning mb-16">
                  {lowStockIngredients.length} ingredient{lowStockIngredients.length > 1 ? 's' : ''} running low on stock
                </div>
              )}
              <div className="flex-between mb-16">
                <div className="toolbar" style={{ margin: 0, padding: 0 }}>
                  <div className="chip-group">
                    <button className={`chip ${filterCategory === 'all' ? 'active' : ''}`} onClick={() => setFilterCategory('all')}>All ({ingredients.length})</button>
                    {categories.map(cat => <button key={cat} className={`chip ${filterCategory === cat ? 'active' : ''}`} onClick={() => setFilterCategory(cat)} style={{ textTransform: 'capitalize' }}>{cat} ({ingredients.filter(i => i.category === cat).length})</button>)}
                  </div>
                </div>
                <div className="flex-center gap-8">
                  <div className="search-box">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }}><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                    <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search..." style={{ paddingLeft: 28 }} />
                  </div>
                  {canAdjustStock && (
                    <button className="btn btn-sm btn-outline" onClick={() => { setWastageForm({ ingredient: '', quantity: 0, notes: '' }); setModalType('wastage'); setShowModal(true); }}>Log Wastage</button>
                  )}
                  {canManage && (
                    <button className="btn btn-primary btn-sm" onClick={() => { setForm({ name: '', category: 'produce', unit: 'kg', currentStock: 0, minimumStock: 0, unitCost: 0 }); setModalType('ingredient'); setShowModal(true); }}>+ Add</button>
                  )}
                </div>
              </div>
              <div className="card" style={{ padding: 0 }}>
                {filteredIngredients.length === 0 ? (
                  <div className="empty-state">
                    <h3>No ingredients</h3>
                    <p className="text-muted">Add ingredients to manage your inventory.</p>
                  </div>
                ) : (
                  <div className="table-wrapper">
                    <table>
                      <thead><tr><th>Name</th><th>Category</th><th>Stock</th><th>Min</th><th>Cost</th><th>Status</th><th className="text-right">Actions</th></tr></thead>
                      <tbody>{filteredIngredients.map(ing => {
                        const isLow = ing.currentStock <= ing.minimumStock;
                        const stockPercent = Math.min((ing.currentStock / Math.max(ing.minimumStock * 2, 1)) * 100, 100);
                        return (
                          <tr key={ing._id}>
                            <td className="font-medium">{ing.name}</td>
                            <td style={{ textTransform: 'capitalize', color: 'var(--text-secondary)' }}>{ing.category}</td>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <span className="font-semibold" style={{ color: isLow ? 'var(--danger)' : 'var(--text)', minWidth: 60 }}>{ing.currentStock} {ing.unit}</span>
                                <div className="progress-bar" style={{ flex: 1, maxWidth: 100 }}>
                                  <div className="progress-bar-fill" style={{ width: `${stockPercent}%`, background: isLow ? 'var(--danger)' : 'var(--success)' }} />
                                </div>
                              </div>
                            </td>
                            <td className="text-muted">{ing.minimumStock} {ing.unit}</td>
                            <td>Rs. {ing.unitCost}</td>
                            <td><span className={`badge badge-${isLow ? 'danger' : 'success'}`}>{isLow ? 'Low Stock' : 'In Stock'}</span></td>
                            <td><div className="flex-center gap-4" style={{ justifyContent: 'flex-end' }}>
                              {canAdjustStock && <button className="btn btn-sm btn-success" onClick={() => handleAdjust(ing._id, 'in')}>+ In</button>}
                              {canAdjustStock && <button className="btn btn-sm btn-warning" onClick={() => handleAdjust(ing._id, 'out')}>- Out</button>}
                            </div></td>
                          </tr>
                        );
                      })}</tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'recipes' && (
            <div>
              <div className="flex-between mb-16">
                <span className="text-muted text-sm">{recipes.length} recipe mappings</span>
                {canManage && <button className="btn btn-primary btn-sm" onClick={() => { setRecipeForm({ menuItem: '', ingredient: '', quantity: 1, unit: 'g', wastePercent: 0 }); setModalType('recipe'); setShowModal(true); }}>+ Add Mapping</button>}
              </div>
              <div className="card" style={{ padding: 0 }}>
                {recipes.length === 0 ? (
                  <div className="empty-state">
                    <h3>No recipe mappings</h3>
                    <p className="text-muted">Link menu items to ingredients to track consumption.</p>
                  </div>
                ) : (
                  <div className="table-wrapper">
                    <table>
                      <thead><tr><th>Menu Item</th><th>Ingredient</th><th>Quantity</th><th>Waste %</th><th className="text-right">Actions</th></tr></thead>
                      <tbody>{recipes.map(r => (
                        <tr key={r._id}>
                          <td className="font-medium">{r.menuItem?.name || '-'}</td>
                          <td>{r.ingredient?.name || '-'}</td>
                          <td>{r.quantity} {r.unit}</td>
                          <td>{r.wastePercent}%</td>
                          <td><div className="flex-center gap-4" style={{ justifyContent: 'flex-end' }}>
                            {canManage && <button className="btn btn-sm btn-ghost btn-danger" onClick={() => handleDeleteRecipe(r._id)}>Delete</button>}
                          </div></td>
                        </tr>
                      ))}</tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'suppliers' && (
            <div>
              <div className="flex-between mb-16">
                <span className="text-muted text-sm">{suppliers.length} suppliers</span>
                {canManage && <button className="btn btn-primary btn-sm" onClick={() => { setSupplierForm({ name: '', contactPerson: '', phone: '', email: '', address: '', paymentTerms: '' }); setModalType('supplier'); setShowModal(true); }}>+ Add Supplier</button>}
              </div>
              {suppliers.length === 0 ? (
                <div className="empty-state">
                  <h3>No suppliers</h3>
                  <p className="text-muted">Add suppliers to manage purchase orders.</p>
                </div>
              ) : (
                <div className="grid grid-2" style={{ gap: 16 }}>
                  {suppliers.map(s => (
                    <div key={s._id} className="card">
                      <h4 className="font-semibold mb-4">{s.name}</h4>
                      {s.contactPerson && <div className="text-sm text-secondary mb-4" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                        {s.contactPerson}
                      </div>}
                      {s.phone && <div className="text-sm text-secondary mb-4" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                        {s.phone}
                      </div>}
                      {s.email && <div className="text-sm text-secondary mb-4" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                        {s.email}
                      </div>}
                      {s.address && <div className="text-sm text-secondary mb-4" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                        {s.address}
                      </div>}
                      {s.paymentTerms && <span className="badge badge-default mt-8">{s.paymentTerms}</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'purchase-orders' && (
            <div>
              <div className="flex-between mb-16">
                <span className="text-muted text-sm">{orders.length} orders</span>
                {canManage && <button className="btn btn-primary btn-sm" onClick={() => { setPoForm({ supplier: '', items: [{ ingredient: '', name: '', quantity: 1, unit: 'kg', unitCost: 0 }], notes: '' }); setModalType('po'); setShowModal(true); }}>+ New Order</button>}
              </div>
              <div className="card" style={{ padding: 0 }}>
                {orders.length === 0 ? (
                  <div className="empty-state">
                    <h3>No purchase orders</h3>
                    <p className="text-muted">Create purchase orders to track supplies.</p>
                  </div>
                ) : (
                  <div className="table-wrapper">
                    <table>
                      <thead><tr><th>Supplier</th><th>Items</th><th>Total</th><th>Status</th><th>Date</th><th className="text-right">Actions</th></tr></thead>
                      <tbody>{orders.map(o => (
                        <tr key={o._id}>
                          <td className="font-medium">{o.supplier?.name || '-'}</td>
                          <td>{o.items?.length} items</td>
                          <td className="font-semibold">Rs. {o.totalAmount?.toLocaleString()}</td>
                          <td><span className={`badge badge-${o.status === 'received' ? 'success' : o.status === 'ordered' ? 'info' : o.status === 'cancelled' ? 'danger' : 'default'}`}>{o.status}</span></td>
                          <td className="text-sm text-secondary">{new Date(o.createdAt).toLocaleDateString()}</td>
                          <td><div className="flex-center gap-4" style={{ justifyContent: 'flex-end' }}>
                            {o.status !== 'received' && o.status !== 'cancelled' && (
                              <button className="btn btn-sm btn-success" onClick={() => handleReceivePO(o._id)}>Receive</button>
                            )}
                          </div></td>
                        </tr>
                      ))}</tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'movements' && (
            <div className="card" style={{ padding: 0 }}>
              {movements.length === 0 ? (
                <div className="empty-state">
                  <h3>No stock movements</h3>
                  <p className="text-muted">Stock adjustments will appear here.</p>
                </div>
              ) : (
                <div className="table-wrapper">
                  <table>
                    <thead><tr><th>Date</th><th>Ingredient</th><th>Type</th><th>Qty</th><th>Previous</th><th>New</th><th>Notes</th><th>By</th></tr></thead>
                    <tbody>{movements.map(m => (
                      <tr key={m._id}>
                        <td className="text-sm text-secondary">{new Date(m.createdAt).toLocaleString()}</td>
                        <td className="font-medium">{m.ingredient?.name || '-'}</td>
                        <td><span className={`badge badge-${m.type === 'in' ? 'success' : m.type === 'out' ? 'warning' : m.type === 'wastage' ? 'danger' : 'info'}`}>{m.type}</span></td>
                        <td className="font-semibold">{m.quantity}</td>
                        <td>{m.previousStock}</td>
                        <td>{m.newStock}</td>
                        <td className="text-sm text-secondary" style={{ maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.notes || m.referenceType || '-'}</td>
                        <td className="text-sm">{m.performedBy?.name || '-'}</td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">
                  {modalType === 'ingredient' ? 'Add Ingredient' : modalType === 'recipe' ? 'Add Recipe Mapping' : modalType === 'supplier' ? 'Add Supplier' : modalType === 'po' ? 'New Purchase Order' : 'Log Wastage'}
                </h3>
                <button className="modal-close" onClick={() => setShowModal(false)}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              </div>

              {modalType === 'ingredient' && (
                <div>
                  <div className="form-group"><label>Name</label><input value={form.name} onChange={e => setForm({...form, name: e.target.value})} /></div>
                  <div className="grid grid-2" style={{ gap: 12 }}>
                    <div className="form-group"><label>Category</label><select value={form.category} onChange={e => setForm({...form, category: e.target.value})}><option value="produce">Produce</option><option value="dairy">Dairy</option><option value="meat">Meat</option><option value="dry">Dry Goods</option><option value="beverage">Beverage</option><option value="other">Other</option></select></div>
                    <div className="form-group"><label>Unit</label><select value={form.unit} onChange={e => setForm({...form, unit: e.target.value})}><option value="kg">Kg</option><option value="g">Gram</option><option value="l">Liter</option><option value="ml">Ml</option><option value="pcs">Pieces</option><option value="pack">Pack</option></select></div>
                  </div>
                  <div className="grid grid-2" style={{ gap: 12 }}>
                    <div className="form-group"><label>Current Stock</label><input type="number" value={form.currentStock} onChange={e => setForm({...form, currentStock: Number(e.target.value)})} /></div>
                    <div className="form-group"><label>Min Stock</label><input type="number" value={form.minimumStock} onChange={e => setForm({...form, minimumStock: Number(e.target.value)})} /></div>
                  </div>
                  <div className="form-group"><label>Unit Cost (Rs.)</label><input type="number" value={form.unitCost} onChange={e => setForm({...form, unitCost: Number(e.target.value)})} /></div>
                  <button className="btn btn-primary mt-16" style={{ width: '100%', justifyContent: 'center' }} onClick={handleAddIngredient}>Add Ingredient</button>
                </div>
              )}

              {modalType === 'recipe' && (
                <div>
                  <div className="form-group"><label>Menu Item</label><select value={recipeForm.menuItem} onChange={e => setRecipeForm({...recipeForm, menuItem: e.target.value})}><option value="">Select item</option>{menuItems.map(m => <option key={m._id} value={m._id}>{m.name}</option>)}</select></div>
                  <div className="form-group"><label>Ingredient</label><select value={recipeForm.ingredient} onChange={e => setRecipeForm({...recipeForm, ingredient: e.target.value})}><option value="">Select ingredient</option>{ingredients.map(i => <option key={i._id} value={i._id}>{i.name} ({i.unit})</option>)}</select></div>
                  <div className="grid grid-2" style={{ gap: 12 }}>
                    <div className="form-group"><label>Quantity</label><input type="number" value={recipeForm.quantity} onChange={e => setRecipeForm({...recipeForm, quantity: Number(e.target.value)})} /></div>
                    <div className="form-group"><label>Unit</label><select value={recipeForm.unit} onChange={e => setRecipeForm({...recipeForm, unit: e.target.value})}><option value="g">Gram</option><option value="kg">Kg</option><option value="ml">Ml</option><option value="l">Liter</option><option value="pcs">Pieces</option><option value="pack">Pack</option></select></div>
                  </div>
                  <div className="form-group"><label>Waste %</label><input type="number" value={recipeForm.wastePercent} onChange={e => setRecipeForm({...recipeForm, wastePercent: Number(e.target.value)})} /></div>
                  <button className="btn btn-primary mt-16" style={{ width: '100%', justifyContent: 'center' }} onClick={handleAddRecipe}>Add Mapping</button>
                </div>
              )}

              {modalType === 'supplier' && (
                <div>
                  <div className="form-group"><label>Supplier Name</label><input value={supplierForm.name} onChange={e => setSupplierForm({...supplierForm, name: e.target.value})} /></div>
                  <div className="grid grid-2" style={{ gap: 12 }}>
                    <div className="form-group"><label>Contact Person</label><input value={supplierForm.contactPerson} onChange={e => setSupplierForm({...supplierForm, contactPerson: e.target.value})} /></div>
                    <div className="form-group"><label>Phone</label><input value={supplierForm.phone} onChange={e => setSupplierForm({...supplierForm, phone: e.target.value})} /></div>
                    <div className="form-group"><label>Email</label><input type="email" value={supplierForm.email} onChange={e => setSupplierForm({...supplierForm, email: e.target.value})} /></div>
                    <div className="form-group"><label>Payment Terms</label><input value={supplierForm.paymentTerms} onChange={e => setSupplierForm({...supplierForm, paymentTerms: e.target.value})} placeholder="Net 30" /></div>
                  </div>
                  <div className="form-group"><label>Address</label><textarea value={supplierForm.address} onChange={e => setSupplierForm({...supplierForm, address: e.target.value})} rows={2} /></div>
                  <button className="btn btn-primary mt-16" style={{ width: '100%', justifyContent: 'center' }} onClick={handleAddSupplier}>Add Supplier</button>
                </div>
              )}

              {modalType === 'po' && (
                <div>
                  <div className="form-group"><label>Supplier</label><select value={poForm.supplier} onChange={e => setPoForm({...poForm, supplier: e.target.value})}><option value="">Select supplier</option>{suppliers.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}</select></div>
                  <div className="section-title">Items</div>
                  {poForm.items.map((item, idx) => (
                    <div key={idx} className="grid grid-2" style={{ gap: 8, marginBottom: 8, padding: 12, border: '1px solid var(--border)', borderRadius: 'var(--radius)' }}>
                      <div className="form-group" style={{ gridColumn: '1/-1' }}><label>Item name</label><input value={item.name} onChange={e => updatePOItem(idx, 'name', e.target.value)} placeholder="e.g. Rice 50kg" /></div>
                      <div className="form-group"><label>Ingredient</label><select value={item.ingredient} onChange={e => updatePOItem(idx, 'ingredient', e.target.value)}><option value="">Select</option>{ingredients.map(i => <option key={i._id} value={i._id}>{i.name}</option>)}</select></div>
                      <div className="form-group"><label>Qty</label><input type="number" value={item.quantity} onChange={e => updatePOItem(idx, 'quantity', Number(e.target.value))} /></div>
                      <div className="form-group"><label>Unit</label><select value={item.unit} onChange={e => updatePOItem(idx, 'unit', e.target.value)}><option value="kg">Kg</option><option value="g">Gram</option><option value="l">Liter</option><option value="ml">Ml</option><option value="pcs">Pieces</option><option value="pack">Pack</option></select></div>
                      <div className="form-group"><label>Unit Cost</label><input type="number" value={item.unitCost} onChange={e => updatePOItem(idx, 'unitCost', Number(e.target.value))} /></div>
                      <div className="form-group" style={{ display: 'flex', alignItems: 'flex-end' }}><button className="btn btn-sm btn-ghost btn-danger" onClick={() => removePOItem(idx)}>Remove</button></div>
                    </div>
                  ))}
                  <button className="btn btn-sm btn-outline mb-12" onClick={addPOItem}>+ Add Item</button>
                  <div className="form-group"><label>Notes</label><textarea value={poForm.notes} onChange={e => setPoForm({...poForm, notes: e.target.value})} rows={2} /></div>
                  <button className="btn btn-primary mt-16" style={{ width: '100%', justifyContent: 'center' }} onClick={handleCreatePO}>Create Purchase Order</button>
                </div>
              )}

              {modalType === 'wastage' && (
                <div>
                  <div className="form-group"><label>Ingredient</label><select value={wastageForm.ingredient} onChange={e => setWastageForm({...wastageForm, ingredient: e.target.value})}><option value="">Select</option>{ingredients.map(i => <option key={i._id} value={i._id}>{i.name} (Stock: {i.currentStock} {i.unit})</option>)}</select></div>
                  <div className="form-group"><label>Quantity</label><input type="number" value={wastageForm.quantity} onChange={e => setWastageForm({...wastageForm, quantity: Number(e.target.value)})} /></div>
                  <div className="form-group"><label>Notes</label><textarea value={wastageForm.notes} onChange={e => setWastageForm({...wastageForm, notes: e.target.value})} rows={2} placeholder="Reason for wastage" /></div>
                  <button className="btn btn-danger mt-16" style={{ width: '100%', justifyContent: 'center' }} onClick={handleWastage}>Log Wastage</button>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default InventoryPage;
