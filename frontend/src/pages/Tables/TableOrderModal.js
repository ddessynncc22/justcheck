import React, { useState, useEffect } from 'react';
import { menuAPI, orderAPI } from '../../api/axios';
import { toast } from 'react-toastify';

const ModifierSelector = ({ item, onAdd }) => {
  const [selectedMods, setSelectedMods] = useState([]);
  const [note, setNote] = useState('');

  const toggleMod = (group, option) => {
    const existing = selectedMods.find(m => m.group === group && m.name === option.name);
    if (existing) {
      setSelectedMods(selectedMods.filter(m => !(m.group === group && m.name === option.name)));
    } else {
      setSelectedMods([...selectedMods, { group, name: option.name, price: option.price || 0 }]);
    }
  };

  const modPrice = selectedMods.reduce((sum, m) => sum + m.price, 0);
  const totalPrice = item.price + modPrice;

  return (
    <div>
      {item.modifiers?.map((modGroup, gi) => (
        <div key={gi} style={{ marginBottom: 12 }}>
          <div className="section-title">{modGroup.group} {modGroup.required ? '*' : ''}</div>
          <div className="flex-center gap-4" style={{ flexWrap: 'wrap' }}>
            {modGroup.options.filter(o => o.isActive !== false).map((opt, oi) => (
              <button key={oi} className="btn btn-sm" style={{
                background: selectedMods.find(m => m.group === modGroup.group && m.name === opt.name) ? 'var(--primary)' : 'white',
                color: selectedMods.find(m => m.group === modGroup.group && m.name === opt.name) ? 'white' : 'var(--text-secondary)',
                border: '1px solid', borderColor: selectedMods.find(m => m.group === modGroup.group && m.name === opt.name) ? 'var(--primary)' : 'var(--border)',
              }} onClick={() => toggleMod(modGroup.group, opt)}>
                {opt.name} {opt.price > 0 ? <strong>+Rs. {opt.price}</strong> : ''}
              </button>
            ))}
          </div>
        </div>
      ))}
      <div className="form-group">
        <label>Special Instructions</label>
        <textarea value={note} onChange={e => setNote(e.target.value)} rows={2} placeholder="Any special requests..." />
      </div>
      <div style={{ fontSize: 20, fontWeight: 700, textAlign: 'center', margin: '16px 0', color: 'var(--primary)' }}>
        Rs. {totalPrice}
      </div>
      <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: 14 }}
        onClick={() => onAdd(selectedMods, note)}>
        Add to Order
      </button>
    </div>
  );
};

const TableOrderModal = ({ table, onClose, onOrderPlaced }) => {
  const [tableOrders, setTableOrders] = useState([]);
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [activeCategory, setActiveCategory] = useState(null);
  const [cart, setCart] = useState([]);
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);
  const [voiding, setVoiding] = useState(null);
  const [removingItem, setRemovingItem] = useState(null);
  const [showModifierModal, setShowModifierModal] = useState(false);
  const [modifierItem, setModifierItem] = useState(null);

  useEffect(() => {
    fetchData();
    fetchTableOrders();
  }, []);

  const fetchData = async () => {
    try {
      const [catRes, itemsRes] = await Promise.all([
        menuAPI.getCategories(),
        menuAPI.getItems({ isActive: true }),
      ]);
      setCategories(catRes.data.data);
      setItems(itemsRes.data.data);
      if (catRes.data.data.length > 0) setActiveCategory(catRes.data.data[0]._id);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchTableOrders = async () => {
    try {
      const res = await orderAPI.getOrders({ table: table._id });
      setTableOrders(res.data.data);
    } catch (err) {
      console.error(err);
    }
  };

  const openModifierModal = (item) => {
    setModifierItem(item);
    setShowModifierModal(true);
  };

  const addToCartWithModifiers = (selectedMods, note) => {
    const item = modifierItem;
    const modPrice = (selectedMods || []).reduce((sum, m) => sum + (m.price || 0), 0);
    const price = item.price + modPrice;
    const mods = (selectedMods || []).map(m => ({ group: m.group, name: m.name, price: m.price }));
    const key = `${item._id}-${mods.map(m => m.name).join(',')}`;
    const existing = cart.find(c => c._mergeKey === key);
    if (existing) {
      setCart(cart.map(c => c._mergeKey === key ? { ...c, quantity: c.quantity + 1 } : c));
    } else {
      setCart([...cart, { _mergeKey: key, _id: item._id, name: item.name, price, quantity: 1, modifiers: mods, note }]);
    }
    setShowModifierModal(false);
    setModifierItem(null);
  };

  const addItemSimple = (item) => {
    const existing = cart.find(c => c._id === item._id && (!c.modifiers || c.modifiers.length === 0) && !c.note);
    if (existing) {
      setCart(cart.map(c => c._id === item._id && (!c.modifiers || c.modifiers.length === 0) && !c.note ? { ...c, quantity: c.quantity + 1 } : c));
    } else {
      setCart([...cart, { _id: item._id, name: item.name, price: item.price, quantity: 1, modifiers: [], note: '' }]);
    }
  };

  const updateQty = (index, delta) => {
    const newCart = [...cart];
    newCart[index].quantity = Math.max(1, newCart[index].quantity + delta);
    setCart(newCart);
  };

  const removeItem = (index) => setCart(cart.filter((_, i) => i !== index));

  const getFilteredItems = () => items.filter(i => (i.category?._id || i.category) === activeCategory && i.isActive);

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const pendingOrders = tableOrders.filter(o => o.status === 'pending');
  const grandTotal = pendingOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);

  const placeOrder = async () => {
    if (cart.length === 0) return toast.error('Cart is empty');
    setPlacing(true);
    try {
      const orderData = {
        type: 'dine-in',
        table: table._id,
        customerName: customerName || undefined,
        customerPhone: customerPhone || undefined,
        items: cart.map(c => ({
          menuItem: c._id,
          name: c.name,
          quantity: c.quantity,
          unitPrice: c.price,
          totalPrice: c.price * c.quantity,
          modifiers: c.modifiers?.length > 0
            ? [{ group: 'add-ons', options: c.modifiers.map(m => ({ name: m.name, price: m.price })) }]
            : undefined,
          notes: c.note || undefined,
        })),
        taxRate: 0,
      };
      await orderAPI.createOrder(orderData);
      toast.success(`Order placed for Table ${table.number}`);
      onOrderPlaced();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to place order');
    } finally {
      setPlacing(false);
    }
  };

  const handleVoidOrder = async (order) => {
    setVoiding(order._id);
    try {
      await orderAPI.voidOrder(order._id, {});
      toast.success(`Order #${order.orderNumber} voided`);
      fetchTableOrders();
      onOrderPlaced();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to void order');
    } finally {
      setVoiding(null);
    }
  };

  const handleRemoveItem = async (order, itemId) => {
    setRemovingItem(itemId);
    try {
      await orderAPI.removeItem(order._id, itemId);
      fetchTableOrders();
      onOrderPlaced();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove item');
    } finally {
      setRemovingItem(null);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 840, width: '95%', maxHeight: '90vh', display: 'flex', flexDirection: 'column', padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '24px 28px 0', borderBottom: '1px solid var(--border)' }}>
          <div className="flex-between">
            <div>
              <div className="flex-center gap-8">
                <h3 className="modal-title" style={{ margin: 0 }}>Table {table.number}</h3>
                <span className={`badge badge-${table.status === 'available' ? 'success' : table.status === 'occupied' ? 'warning' : 'info'}`}>
                  {table.status}
                </span>
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>{table.capacity} seats</div>
            </div>
            <button className="modal-close" onClick={onClose}>✕</button>
          </div>
        </div>

        {pendingOrders.length > 0 && (
          <div style={{ margin: '16px 28px 0', borderRadius: 'var(--radius)', border: '1px solid var(--border)', overflow: 'hidden' }}>
            <div className="flex-between" style={{ padding: '10px 16px', background: 'var(--bg)', borderBottom: '1px solid var(--border)', fontSize: 13, fontWeight: 600 }}>
              <span>Active Orders</span>
              <span style={{ color: 'var(--primary)' }}>Total: Rs. {grandTotal.toLocaleString()}</span>
            </div>
            <div style={{ padding: '8px 16px' }}>
              {pendingOrders.map(order => {
                const grouped = order.items?.reduce((acc, item) => {
                  const existing = acc.find(a => a.name === item.name);
                  if (existing) {
                    existing.quantity += item.quantity;
                    existing.totalPrice += item.totalPrice;
                  } else {
                    acc.push({ ...item });
                  }
                  return acc;
                }, []);
                return (
                  <div key={order._id} style={{ padding: '4px 0' }}>
                    {grouped?.map((item, i) => (
                      <div key={item._id || i} className="flex-between" style={{ fontSize: 13, padding: '4px 0' }}>
                        <span>{item.name} x{item.quantity}</span>
                        <div className="flex-center gap-4">
                          <span style={{ fontWeight: 500 }}>Rs. {item.totalPrice?.toLocaleString()}</span>
                          <button className="btn btn-sm btn-ghost" style={{ padding: 0, width: 18, height: 18, fontSize: 11, lineHeight: '18px', textAlign: 'center', color: 'var(--danger)', borderRadius: '50%' }}
                            onClick={() => handleRemoveItem(order, item._id)} disabled={removingItem === item._id}>
                            x
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div style={{ flex: 1, overflow: 'auto', padding: '16px 28px 0' }}>
          <div className="flex-center gap-4" style={{ marginBottom: 12, overflow: 'auto' }}>
            {categories.map(cat => (
              <button key={cat._id} className="btn btn-sm" style={{
                background: activeCategory === cat._id ? 'var(--primary)' : 'white',
                color: activeCategory === cat._id ? 'white' : 'var(--text-secondary)',
                border: '1px solid', borderColor: activeCategory === cat._id ? 'var(--primary)' : 'var(--border)',
                borderRadius: 999, whiteSpace: 'nowrap', flexShrink: 0, padding: '6px 16px',
              }} onClick={() => setActiveCategory(cat._id)}>{cat.name}</button>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 10, marginBottom: 16 }}>
            {getFilteredItems().map(item => (
              <div key={item._id} onClick={() => item.modifiers?.length > 0 ? openModifierModal(item) : addItemSimple(item)} style={{
                padding: 14, border: '1px solid var(--border)', borderRadius: 'var(--radius)',
                background: 'white', cursor: 'pointer', transition: 'all 0.15s',
              }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--primary)'; e.currentTarget.style.boxShadow = '0 2px 8px rgba(99,102,241,0.1)'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.boxShadow = 'none'; }}>
                <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 2 }}>{item.name}</div>
                <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--primary)' }}>Rs. {item.price}</div>
                {item.modifiers?.length > 0 && <div style={{ fontSize: 10, color: 'var(--primary)', marginTop: 4 }}>✨ Add-ons</div>}
              </div>
            ))}
            {getFilteredItems().length === 0 && (
              <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                No items in this category
              </div>
            )}
          </div>
        </div>

        {cart.length > 0 && (
          <div style={{ borderTop: '1px solid var(--border)', padding: 16, background: 'var(--bg)' }}>
            <div style={{ maxHeight: 160, overflow: 'auto', marginBottom: 10 }}>
              {cart.map((item, i) => (
                <div key={i} className="flex-between" style={{ padding: '6px 0', fontSize: 13, borderBottom: '1px solid var(--border-light)' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ fontWeight: 500 }}>{item.name}</span>
                    {item.modifiers?.length > 0 && <span style={{ color: 'var(--text-muted)', fontSize: 12 }}> +{item.modifiers.map(m => m.name).join(',')}</span>}
                  </div>
                  <div className="flex-center gap-4" style={{ flexShrink: 0 }}>
                    <button className="btn btn-sm btn-outline" style={{ padding: '1px 5px', fontSize: 11, minWidth: 22, height: 22, borderRadius: 4 }} onClick={() => updateQty(i, -1)}>−</button>
                    <span style={{ minWidth: 16, textAlign: 'center', fontWeight: 600, fontSize: 14 }}>{item.quantity}</span>
                    <button className="btn btn-sm btn-outline" style={{ padding: '1px 5px', fontSize: 11, minWidth: 22, height: 22, borderRadius: 4 }} onClick={() => updateQty(i, 1)}>+</button>
                    <span style={{ fontWeight: 600, minWidth: 60, textAlign: 'right', fontSize: 14 }}>Rs. {item.price * item.quantity}</span>
                    <button className="btn btn-sm btn-ghost" style={{ color: 'var(--danger)', padding: '1px 4px', fontSize: 12 }} onClick={() => removeItem(i)}>✕</button>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex-center gap-8" style={{ marginBottom: 10 }}>
              <input placeholder="Customer name" value={customerName} onChange={e => setCustomerName(e.target.value)}
                style={{ flex: 1, padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', fontSize: 13, background: 'white' }} />
              <input placeholder="Phone" value={customerPhone} onChange={e => setCustomerPhone(e.target.value)}
                style={{ flex: 1, padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', fontSize: 13, background: 'white' }} />
            </div>
            <div className="flex-between" style={{ fontSize: 18, fontWeight: 700, marginBottom: 10 }}>
              <span>Cart Total</span><span style={{ color: 'var(--primary)' }}>Rs. {subtotal.toLocaleString()}</span>
            </div>
            <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: 12, fontSize: 15 }}
              onClick={placeOrder} disabled={placing}>
              {placing ? 'Placing Order...' : 'Place Order'}
            </button>
          </div>
        )}

        {cart.length === 0 && pendingOrders.length === 0 && (
          <div style={{ padding: '40px 28px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 14 }}>
            Tap an item above to add it to the order
          </div>
        )}

        {showModifierModal && modifierItem && (
          <div className="modal-overlay" onClick={() => { setShowModifierModal(false); setModifierItem(null); }}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">{modifierItem.name}</h3>
                <span style={{ fontSize: 18, fontWeight: 700, color: 'var(--primary)' }}>Rs. {modifierItem.price}</span>
                <button className="modal-close" onClick={() => { setShowModifierModal(false); setModifierItem(null); }}>✕</button>
              </div>
              <ModifierSelector item={modifierItem} onAdd={addToCartWithModifiers} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TableOrderModal;
