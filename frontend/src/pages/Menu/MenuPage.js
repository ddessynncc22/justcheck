import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { menuAPI } from '../../api/axios';
import { toast } from 'react-toastify';
import Sidebar from '../../components/common/Sidebar';

const MenuPage = () => {
  const { user } = useAuth();
  const canManage = ['owner', 'manager'].includes(user?.role);
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [activeTab, setActiveTab] = useState('items');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [search, setSearch] = useState('');
  const [showCatModal, setShowCatModal] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [catForm, setCatForm] = useState({ name: '', nameNp: '', isActive: true });
  const [form, setForm] = useState({ name: '', nameNp: '', description: '', price: '', category: '', isActive: true });

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try { const [catRes, itemRes] = await Promise.all([menuAPI.getCategories(), menuAPI.getItems()]); setCategories(catRes.data.data); setItems(itemRes.data.data); }
    catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const openCreate = () => { setEditingItem(null); setForm({ name: '', nameNp: '', description: '', price: '', category: categories[0]?._id || '', isActive: true }); setShowModal(true); };
  const openEdit = (item) => { setEditingItem(item); setForm({ name: item.name, nameNp: item.nameNp || '', description: item.description || '', price: item.price, category: item.category, isActive: item.isActive }); setShowModal(true); };

  const handleSave = async () => {
    try {
      if (editingItem) { await menuAPI.updateItem(editingItem._id, form); toast.success('Item updated'); }
      else { await menuAPI.createItem(form); toast.success('Item created'); }
      setShowModal(false); fetchData();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to save'); }
  };

  const handleDelete = async (id) => { if (!window.confirm('Delete this item?')) return; try { await menuAPI.deleteItem(id); toast.success('Item deleted'); fetchData(); } catch (err) { toast.error('Failed to delete'); } };
  const toggleActive = async (id) => { try { await menuAPI.toggleItem(id); fetchData(); } catch (err) { toast.error('Failed to toggle'); } };

  const openCatCreate = () => { setEditingCat(null); setCatForm({ name: '', nameNp: '', isActive: true }); setShowCatModal(true); };
  const openCatEdit = (cat) => { setEditingCat(cat); setCatForm({ name: cat.name, nameNp: cat.nameNp || '', isActive: cat.isActive }); setShowCatModal(true); };
  const handleCatSave = async () => {
    try {
      if (editingCat) { await menuAPI.updateCategory(editingCat._id, catForm); toast.success('Category updated'); }
      else { await menuAPI.createCategory(catForm); toast.success('Category created'); }
      setShowCatModal(false); fetchData();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to save category'); }
  };
  const handleCatDelete = async (id) => { if (!window.confirm('Delete this category?')) return; try { await menuAPI.deleteCategory(id); toast.success('Category deleted'); fetchData(); } catch (err) { toast.error('Failed to delete'); } };

  const filteredItems = items.filter(i => search === '' || i.name.toLowerCase().includes(search.toLowerCase()) || i.nameNp?.includes(search));

  if (loading) return <div className="app-layout"><Sidebar /><main className="main-content"><div className="spinner" /></main></div>;

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div className="topbar">
          <h2>Menu</h2>
          <div className="flex-center gap-12">
            <div className="search-box"><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search menu..." /></div>
            {canManage && <button className="btn btn-primary" onClick={openCreate}>+ Add Item</button>}
          </div>
        </div>
        <div className="page-content">
          <div className="tabs">
            <button className={`tab ${activeTab === 'items' ? 'active' : ''}`} onClick={() => setActiveTab('items')}>Menu Items ({items.length})</button>
            <button className={`tab ${activeTab === 'categories' ? 'active' : ''}`} onClick={() => setActiveTab('categories')}>Categories ({categories.length})</button>
          </div>

          {activeTab === 'items' && (
            <div className="card" style={{ padding: 0 }}>
              {filteredItems.length === 0 ? (
                <div className="empty-state"><h3>No menu items</h3><p className="text-muted">Click "Add Item" to create your first menu item.</p></div>
              ) : (
                <div className="table-wrapper">
                  <table>
                    <thead><tr><th>Name</th><th>Nepali Name</th><th>Category</th><th>Price</th><th>Variants</th><th>Status</th><th className="text-right">Actions</th></tr></thead>
                    <tbody>
                      {filteredItems.map(item => (
                        <tr key={item._id}>
                          <td className="font-medium">{item.name}</td>
                          <td className="text-sm text-muted">{item.nameNp || '-'}</td>
                          <td className="text-sm">{categories.find(c => c._id === (item.category?._id || item.category))?.name || '-'}</td>
                          <td className="font-semibold">Rs. {item.price}</td>
                          <td><span className="badge badge-default">{item.variants?.length || 0} variants</span></td>
                          <td><span className={`badge badge-${item.isActive ? 'success' : 'danger'}`} style={{ cursor: 'pointer' }} onClick={() => toggleActive(item._id)}>{item.isActive ? 'Active' : 'Inactive'}</span></td>
                          <td><div className="flex gap-4" style={{ justifyContent: 'flex-end' }}>
                            {canManage && <button className="btn btn-sm btn-outline" onClick={() => openEdit(item)}>Edit</button>}
                            {canManage && <button className="btn btn-sm btn-ghost" style={{ color: 'var(--danger)' }} onClick={() => handleDelete(item._id)}>Delete</button>}
                          </div></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'categories' && (
            <div>
              <div className="flex-between mb-12">
                <span className="section-title">All Categories</span>
                {canManage && <button className="btn btn-primary" onClick={openCatCreate}>+ Add Category</button>}
              </div>
              {categories.length === 0 ? (
                <div className="card">
                  <div className="empty-state"><h3>No categories</h3><p className="text-muted">Create a category to start organizing your menu items.</p></div>
                </div>
              ) : (
                <div className="grid grid-3 gap-12">
                  {categories.map(cat => (
                    <div key={cat._id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div className="flex-between">
                        <span className="font-semibold">{cat.name}</span>
                        <span className={`badge badge-${cat.isActive ? 'success' : 'danger'}`}>{cat.isActive ? 'Active' : 'Inactive'}</span>
                      </div>
                      <span className="text-sm text-muted">{cat.nameNp || '-'}</span>
                      <div className="flex-between">
                        <span className="text-sm text-muted">{items.filter(i => i.category === cat._id).length} items</span>
                        {canManage && (
                          <div className="flex gap-4">
                            <button className="btn btn-sm btn-outline" onClick={() => openCatEdit(cat)}>Edit</button>
                            <button className="btn btn-sm btn-ghost" style={{ color: 'var(--danger)' }} onClick={() => handleCatDelete(cat._id)}>Delete</button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">{editingItem ? 'Edit Item' : 'Add Menu Item'}</h3>
                <button className="modal-close" onClick={() => setShowModal(false)}>x</button>
              </div>
              <div className="form-group"><label>Name</label><input value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="Item name" /></div>
              <div className="form-group"><label>Name (Nepali)</label><input value={form.nameNp} onChange={e => setForm({...form, nameNp: e.target.value})} placeholder=" " /></div>
              <div className="form-group"><label>Description</label><textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} placeholder="Description" rows={3} /></div>
              <div className="grid grid-2 gap-12">
                <div className="form-group"><label>Price (Rs.)</label><input type="number" value={form.price} onChange={e => setForm({...form, price: e.target.value})} placeholder="0" /></div>
                <div className="form-group"><label>Category</label><select value={form.category} onChange={e => setForm({...form, category: e.target.value})}>{categories.map(cat => <option key={cat._id} value={cat._id}>{cat.name}</option>)}</select></div>
              </div>
              <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={handleSave}>{editingItem ? 'Update' : 'Create'} Item</button>
            </div>
          </div>
        )}
        {showCatModal && (
          <div className="modal-overlay" onClick={() => setShowCatModal(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">{editingCat ? 'Edit Category' : 'Add Category'}</h3>
                <button className="modal-close" onClick={() => setShowCatModal(false)}>x</button>
              </div>
              <div className="form-group"><label>Name</label><input value={catForm.name} onChange={e => setCatForm({...catForm, name: e.target.value})} placeholder="Category name" /></div>
              <div className="form-group"><label>Name (Nepali)</label><input value={catForm.nameNp} onChange={e => setCatForm({...catForm, nameNp: e.target.value})} placeholder=" " /></div>
              <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={handleCatSave}>{editingCat ? 'Update' : 'Create'} Category</button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default MenuPage;
