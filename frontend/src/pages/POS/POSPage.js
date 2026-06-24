import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { orderAPI, tableAPI, menuAPI } from '../../api/axios';
import { toast } from 'react-toastify';
import Sidebar from '../../components/common/Sidebar';
import { useTenant } from '../../contexts/TenantContext';
import ModifierModal from '../Orders/ModifierModal';

const paymentMethods = [
  { value: 'cash', label: 'Cash' },
  { value: 'card', label: 'Card' },
  { value: 'esewa', label: 'eSewa' },
  { value: 'khalti', label: 'Khalti' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
];

const printWindow = (title, html) => {
  const win = window.open('', title, 'width=400,height=600');
  win.document.write(`<html><head><title>${title}</title><style>body{font-family:monospace;padding:20px;font-size:12px}table{width:100%;border-collapse:collapse}td,th{padding:4px 2px;text-align:left}th{border-bottom:1px solid #000}.right{text-align:right}.center{text-align:center}.total{border-top:2px solid #000;font-weight:bold}hr{border:none;border-top:1px dashed #000}</style></head><body>${html}<script>window.print();window.close();</script></body></html>`);
  win.document.close();
};

const POSPage = () => {
  const { user, logout } = useAuth();
  const { tenant } = useTenant();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const canProcessPayment = ['owner', 'manager', 'cashier'].includes(user?.role);
  const [tables, setTables] = useState([]);
  const [selectedTable, setSelectedTable] = useState(null);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingBill, setLoadingBill] = useState(false);

  const [showPayment, setShowPayment] = useState(false);
  const [payments, setPayments] = useState([{ method: 'cash', amount: 0 }]);
  const [discountType, setDiscountType] = useState('none');
  const [discountValue, setDiscountValue] = useState(0);
  const [couponCode, setCouponCode] = useState('');
  const [serviceCharge, setServiceCharge] = useState(0);
  const [taxExempt, setTaxExempt] = useState(false);

  const [menuItems, setMenuItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [addingItem, setAddingItem] = useState(false);
  const [removingItem, setRemovingItem] = useState(null);
  const [modifierItem, setModifierItem] = useState(null);
  const [showModifierModal, setShowModifierModal] = useState(false);
  const [pendingReceipt, setPendingReceipt] = useState(null);

  const TAX_RATE = 0.13;
  const calcVat = (inclusiveTotal) => Math.round((inclusiveTotal * TAX_RATE / (1 + TAX_RATE)) * 100) / 100;
  const calcBase = (inclusiveTotal) => Math.round((inclusiveTotal / (1 + TAX_RATE)) * 100) / 100;

  useEffect(() => {
    fetchTables();
    fetchMenu();
  }, []);

  const fetchMenu = async () => {
    try {
      const [catRes, itemRes] = await Promise.all([
        menuAPI.getCategories(),
        menuAPI.getItems({ active: true }),
      ]);
      setCategories(catRes.data.data || []);
      setMenuItems(itemRes.data.data || []);
    } catch (err) {
      console.error('Failed to load menu', err);
    }
  };

  const filteredItems = useMemo(() => {
    let items = menuItems;
    if (activeCategory !== 'all') {
      items = items.filter(i => i.category === activeCategory || i.category?._id === activeCategory);
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      items = items.filter(i => i.name.toLowerCase().includes(q));
    }
    return items;
  }, [menuItems, activeCategory, searchQuery]);

  const handleAddItem = async (item) => {
    if (item.modifiers?.length > 0) {
      setModifierItem(item);
      setShowModifierModal(true);
      return;
    }
    addItemSimple(item);
  };

  const addItemSimple = async (item) => {
    setAddingItem(true);
    try {
      if (order) {
        await orderAPI.addItem(order._id, {
          menuItem: item._id,
          name: item.name,
          quantity: 1,
          unitPrice: item.price,
        });
        await refreshMergedOrder();
      } else {
        const res = await orderAPI.createOrder({
          type: 'dine-in',
          table: selectedTable,
          items: [{
            menuItem: item._id,
            name: item.name,
            quantity: 1,
            unitPrice: item.price,
            totalPrice: item.price,
          }],
          taxRate: 0,
        });
        setOrder(res.data.data);
        toast.success(`Order created`);
        fetchTables();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add item');
    } finally {
      setAddingItem(false);
    }
  };

  const addToCartWithModifiers = async (selectedMods, note) => {
    const item = modifierItem;
    const mods = (selectedMods || []).map(m => ({ group: m.group, name: m.name, price: m.price }));

    setAddingItem(true);
    try {
      if (order) {
        await orderAPI.addItem(order._id, {
          menuItem: item._id,
          name: item.name,
          quantity: 1,
          unitPrice: item.price,
          modifiers: mods.length > 0 ? [{ group: 'add-ons', options: mods.map(m => ({ name: m.name, price: m.price })) }] : undefined,
          notes: note || undefined,
        });
        await refreshMergedOrder();
      } else {
        const res = await orderAPI.createOrder({
          type: 'dine-in',
          table: selectedTable,
          items: [{
            menuItem: item._id,
            name: item.name,
            quantity: 1,
            unitPrice: item.price,
            totalPrice: item.price,
            modifiers: mods.length > 0 ? [{ group: 'add-ons', options: mods.map(m => ({ name: m.name, price: m.price })) }] : undefined,
            notes: note || undefined,
          }],
          taxRate: 0,
        });
        setOrder(res.data.data);
        toast.success(`Order created`);
        fetchTables();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add item');
    } finally {
      setAddingItem(false);
    }
    setShowModifierModal(false);
    setModifierItem(null);
  };

  const mergeOrdersIntoOne = (ordersList) => {
    const primary = ordersList[0];
    const allItems = ordersList.flatMap(o => o.items.map(item => ({ ...item, _sourceOrderId: o._id })));
    const merged = [];
    for (const item of allItems) {
      const existing = merged.find(m => {
        const midA = typeof m.menuItem === 'object' ? m.menuItem?._id?.toString() : m.menuItem?.toString();
        const midB = typeof item.menuItem === 'object' ? item.menuItem?._id?.toString() : item.menuItem?.toString();
        if (midA !== midB) return false;
        const modsA = m.modifiers?.[0]?.options?.map(o => o.name).sort().join(',') || '';
        const modsB = item.modifiers?.[0]?.options?.map(o => o.name).sort().join(',') || '';
        return modsA === modsB && (m.notes || '') === (item.notes || '');
      });
      if (existing) {
        existing.quantity += item.quantity;
        existing.totalPrice = existing.quantity * existing.unitPrice;
      } else {
        merged.push({ ...item });
      }
    }
    let subtotal = 0;
    merged.forEach(item => {
      item.totalPrice = item.quantity * item.unitPrice;
      if (item.modifiers) {
        item.modifiers.forEach(mod => {
          if (mod.options) mod.options.forEach(opt => { item.totalPrice += opt.price * item.quantity; });
        });
      }
      subtotal += item.totalPrice;
    });
    primary.items = merged;
    primary.subtotal = subtotal;
    primary.totalAmount = Math.max(0, subtotal + (primary.taxAmount || 0) - (primary.discountAmount || 0) + (primary.serviceCharge || 0) + (primary.deliveryCharge || 0));
    return primary;
  };

  const refreshMergedOrder = async () => {
    try {
      const res = await orderAPI.getOrders({ table: selectedTable, status: 'pending' });
      const orders = res.data.data;
      if (orders.length > 0) {
        const fullOrders = await Promise.all(orders.map(o => orderAPI.getOrder(o._id)));
        const all = fullOrders.map(fo => fo.data.data);
        setOrder(mergeOrdersIntoOne(all));
      } else {
        setOrder(null);
      }
    } catch (err) { console.error(err); }
  };

  const removeOrderItem = async (itemId) => {
    if (!order) return;
    setRemovingItem(itemId);
    try {
      const item = order.items.find(i => i._id === itemId);
      const sourceOrderId = item?._sourceOrderId || order._id;
      const res = await orderAPI.removeItem(sourceOrderId, itemId);
      const updated = res.data.data;
      if (!updated || !updated.items?.length) {
        await refreshMergedOrder();
        if (!order) toast.info('All items removed, order cancelled');
        fetchTables();
      } else {
        await refreshMergedOrder();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove item');
    } finally {
      setRemovingItem(null);
    }
  };

  useEffect(() => {
    const tableId = searchParams.get('tableId');
    if (tableId && tables.length > 0) {
      const table = tables.find(t => t._id === tableId);
      if (table && table.status === 'occupied') {
        setSelectedTable(tableId);
      }
    }
  }, [searchParams, tables]);

  useEffect(() => {
    if (selectedTable) {
      fetchOrder();
    } else {
      setOrder(null);
    }
  }, [selectedTable]);

  const fetchTables = async () => {
    try {
      const res = await tableAPI.getTables();
      const data = res.data.data;
      data.sort((a, b) => {
        const numA = parseInt(a.number.match(/\d+/)?.[0] || 0, 10);
        const numB = parseInt(b.number.match(/\d+/)?.[0] || 0, 10);
        return numA - numB;
      });
      setTables(data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const fetchOrder = async () => {
    setLoadingBill(true);
    setOrder(null);
    setDiscountType('none');
    setDiscountValue(0);
    setCouponCode('');
    setServiceCharge(0);
    setTaxExempt(false);
    try {
      const res = await orderAPI.getOrders({ table: selectedTable, status: 'pending' });
      const orders = res.data.data;
      if (orders.length > 0) {
        const fullOrders = await Promise.all(orders.map(o => orderAPI.getOrder(o._id)));
        const all = fullOrders.map(fo => fo.data.data);
        setOrder(mergeOrdersIntoOne(all));
      }
    } catch (err) { console.error(err); }
    finally { setLoadingBill(false); }
  };

  const handleTableSelect = (tableId) => {
    setSelectedTable(tableId);
  };

  const handlePay = () => {
    if (!order) return toast.error('No active order for this table');
    const amount = finalTotal || 0;
    setPayments([{ method: 'cash', amount }]);
    setShowPayment(true);
  };

  const addPayment = () => setPayments([...payments, { method: 'cash', amount: 0 }]);
  const removePayment = (idx) => setPayments(payments.filter((_, i) => i !== idx));
  const updatePayment = (idx, field, val) => {
    const p = [...payments];
    p[idx] = { ...p[idx], [field]: val };
    setPayments(p);
  };

  const currentTotal = order?.subtotal || 0;
  const discAmount = discountType === 'percentage' ? currentTotal * discountValue / 100 : discountType === 'flat' ? discountValue : 0;
  const vatDisplay = taxExempt ? 0 : calcVat(order?.subtotal || 0);
  const baseSubtotal = taxExempt ? (order?.subtotal || 0) : calcBase(order?.subtotal || 0);
  const finalTotal = Math.max(0, currentTotal - discAmount + serviceCharge);

  const confirmPayment = async () => {
    const totalPaid = payments.reduce((s, p) => s + Number(p.amount), 0);
    if (totalPaid < finalTotal) return toast.error('Payment amount is less than total');
    try {
      for (const p of payments) {
        await orderAPI.addPayment(order._id, { method: p.method, amount: Number(p.amount) });
      }
      toast.success(`Payment completed for Table ${tables.find(t => t._id === selectedTable)?.number}`);
      setShowPayment(false);
      setPendingReceipt({ order: { ...order }, payments: [...payments] });
      setSelectedTable(null);
      fetchTables();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to process payment');
    }
  };

  const buildReceiptContent = (orderData, paymentsData, bs, tv, dt, ft) => {
    const t = tenant || {};
    const addr = t.address
      ? typeof t.address === 'string' ? t.address
        : [t.address.street, t.address.city, t.address.state].filter(Boolean).join(', ')
      : '';
    const itemsHtml = orderData.items.map(i => {
      const lineTotal = (i.unitPrice * i.quantity).toLocaleString();
      const name = i.name.length > 24 ? i.name.slice(0, 22) + '..' : i.name;
      const mods = i.modifiers?.[0]?.options?.map(o => o.name).join(', ');
      return `<tr><td>${name}</td><td class="right">${i.quantity}</td><td class="amt">${lineTotal}</td></tr>` +
        (mods ? `<tr><td colspan="3" class="small" style="padding-left:8px">+ ${mods}</td></tr>` : '') +
        (i.notes ? `<tr><td colspan="3" class="small" style="padding-left:8px">Note: ${i.notes}</td></tr>` : '');
    }).join('');
    return `
      <h2>${t.name || user?.tenant?.name || 'Cafe'}</h2>
      ${addr ? `<p class="center small">${addr}</p>` : ''}
      ${t.contactPhone ? `<p class="center small">Tel: ${t.contactPhone}</p>` : ''}
      ${t.vatNumber ? `<p class="center small">VAT: ${t.vatNumber}</p>` : ''}
      <p class="center" style="margin:6px 0 2px;font-size:10px">
        #${orderData.orderNumber} | ${new Date(orderData.createdAt).toLocaleDateString()}<br/>
        ${orderData.type.toUpperCase()}${orderData.table?.number ? ` | Table ${orderData.table.number}` : ''}
      </p>
      <hr/>
      <table><tr><th>Item</th><th style="text-align:center">Qty</th><th style="text-align:right">Amount</th></tr>${itemsHtml}</table>
      <hr/>
      <div class="flex-between small"><span>Subtotal (excl. VAT)</span><span>Rs. ${bs.toLocaleString()}</span></div>
      <div class="flex-between small"><span>VAT (13%)</span><span>Rs. ${tv.toLocaleString()}</span></div>
      ${dt ? `<div class="flex-between small" style="color:red"><span>Discount</span><span>-Rs. ${dt.toLocaleString()}</span></div>` : ''}
      ${serviceCharge ? `<div class="flex-between small"><span>Service Charge</span><span>Rs. ${serviceCharge.toLocaleString()}</span></div>` : ''}
      <div class="flex-between total"><span>TOTAL</span><span>Rs. ${ft.toLocaleString()}</span></div>
      <hr/>
      ${paymentsData.map(p => `<div class="flex-between small"><span>${p.method.toUpperCase()}</span><span>Rs. ${Number(p.amount).toLocaleString()}</span></div>`).join('')}
      <hr/>
      <p class="center" style="font-weight:700;margin:4px 0">Thank you!</p>
      ${t.receiptFooter ? `<p class="center small" style="margin:2px 0">${t.receiptFooter}</p>` : ''}`;
  };

  const buildReceiptHtml = (orderData, paymentsData, bs, tv, dt, ft, copies = 1) => {
    const content = Array(copies).fill(null).map(() => buildReceiptContent(orderData, paymentsData, bs, tv, dt, ft))
      .join('\n<hr style="border:none;border-top:2px dashed #000;margin:12px 0"/><p class="center" style="font-size:13px;font-weight:700;margin:4px 0">- - - C O P Y - - -</p>\n');
    return `<html><head><title>Receipt</title><style>
      body{font-family:'Courier New',Courier,monospace;padding:12px 16px;font-size:11px;width:280px;margin:0 auto;line-height:1.4}
      h2{margin:0 0 2px;font-size:15px;text-align:center}
      .center{text-align:center;margin:2px 0}
      .small{font-size:10px;color:#555}
      table{width:100%;border-collapse:collapse;margin:4px 0}
      td,th{padding:2px 0;text-align:left}
      th{border-bottom:1px solid #000;font-size:10px;text-transform:uppercase}
      .right{text-align:right}
      .amt{text-align:right;white-space:nowrap}
      .flex-between{display:flex;justify-content:space-between;padding:1px 0}
      .total{border-top:2px solid #000;font-weight:700;font-size:13px;padding-top:4px;margin-top:2px}
      hr{border:none;border-top:1px dashed #000;margin:6px 0}
    </style></head><body>${content}</body></html>`;
  };

  const printReceipt = (orderData, paymentsData) => {
    const sb = orderData.subtotal || 0;
    const bs = taxExempt ? sb : calcBase(sb);
    const tv = taxExempt ? 0 : calcVat(sb);
    const dt = discountType === 'percentage' ? sb * discountValue / 100 : discountType === 'flat' ? discountValue : 0;
    const ft = Math.max(0, sb - dt + serviceCharge);
    printWindow('Receipt', buildReceiptHtml(orderData, paymentsData, bs, tv, dt, ft, 2));
  };

  const selectedTableObj = tables.find(t => t._id === selectedTable);

  if (loading) return <div className="app-layout"><Sidebar /><main className="main-content"><div className="spinner" /></main></div>;

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div className="topbar">
          <h2>POS - Payment</h2>
          <div className="flex-center gap-12">
            <button className="btn btn-sm btn-outline" onClick={() => navigate('/orders')}>Orders</button>
            <span className="text-sm text-muted">{user?.name}</span>
            <button onClick={logout} className="btn btn-outline btn-sm">Logout</button>
          </div>
        </div>
        <div className="page-content">
          <div className="toolbar">
            <div className="flex-center gap-4" style={{ flexWrap: 'wrap' }}>
              {tables.filter(t => t.status === 'occupied').length === 0 ? (
                <span className="text-sm text-muted">No tables with pending orders</span>
              ) : (
                tables.filter(t => t.status === 'occupied').map(t => (
                  <button key={t._id}
                    className={`chip ${selectedTable === t._id ? 'active' : ''}`}
                    onClick={() => handleTableSelect(t._id)}>
                    Table {t.number}
                  </button>
                ))
              )}
            </div>
          </div>

          {!selectedTable && (
            <div className="empty-state">
              <h3>Select a table</h3>
              <p className="text-muted">Choose an occupied table above to view the bill and process payment.</p>
            </div>
          )}

          {selectedTable && loadingBill && (
            <div className="spinner" />
          )}

          {selectedTable && !loadingBill && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 20, alignItems: 'start' }}>
              <div className="card">
                <div className="card-header">
                  <div className="card-title">
                    Menu Browser
                    <span className="text-sm text-muted" style={{ marginLeft: 8, fontWeight: 400 }}>
                      · Table {selectedTableObj?.number}
                    </span>
                  </div>
                  <input
                    placeholder="Search menu..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    style={{ padding: '6px 10px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', fontSize: 13, width: 200 }}
                  />
                </div>
                <div className="flex-center gap-4" style={{ flexWrap: 'wrap', padding: '8px 16px', borderBottom: '1px solid var(--border)' }}>
                  <button className={`chip ${activeCategory === 'all' ? 'active' : ''}`} onClick={() => setActiveCategory('all')}>All</button>
                  {categories.map(cat => (
                    <button key={cat._id} className={`chip ${activeCategory === cat._id || activeCategory === cat.name ? 'active' : ''}`}
                      onClick={() => setActiveCategory(cat._id)}>
                      {cat.name}
                    </button>
                  ))}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 8, padding: 12, maxHeight: 'calc(100vh - 320px)', overflowY: 'auto' }}>
                  {filteredItems.length === 0 && (
                    <div className="text-sm text-muted" style={{ gridColumn: '1/-1', textAlign: 'center', padding: 40 }}>
                      No menu items found
                    </div>
                  )}
                  {filteredItems.map(item => (
                    <button key={item._id} className="menu-item-btn"
                      onClick={() => handleAddItem(item)}
                      disabled={addingItem}
                      style={{
                        padding: '10px 8px',
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--radius)',
                        background: 'var(--card-bg)',
                        cursor: 'pointer',
                        textAlign: 'center',
                        transition: 'all 0.15s',
                        opacity: item.available === false ? 0.5 : 1,
                      }}
                      onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--primary)'; e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.08)'; }}
                      onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.boxShadow = 'none'; }}>
                      <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 2 }}>{item.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--primary)', fontWeight: 700 }}>Rs. {item.price}</div>
                      {item.modifiers?.length > 0 && <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>✧ options</div>}
                    </button>
                  ))}
                </div>
              </div>

              {!order ? (
                <div className="card">
                  <div className="card-header">
                    <div className="card-title">New Order</div>
                  </div>
                  <div className="empty-state" style={{ padding: '40px 16px' }}>
                    <p className="text-muted">Click a menu item to create an order for Table {selectedTableObj?.number}.</p>
                  </div>
                </div>
              ) : (
                <div className="card" style={{ position: 'sticky', top: 24 }}>
                  <div className="card-header">
                    <div className="card-title">
                      Table {selectedTableObj?.number}
                      <span className="badge badge-warning" style={{ marginLeft: 8 }}>{order.status}</span>
                    </div>
                    <div className="text-sm text-muted">Order #{order.orderNumber}</div>
                  </div>
                  <div style={{ maxHeight: 'calc(100vh - 460px)', overflowY: 'auto', padding: '0 16px' }}>
                    {order.items?.length === 0 ? (
                      <div className="text-sm text-muted" style={{ textAlign: 'center', padding: 24 }}>
                        No items yet. Click a menu item to add.
                      </div>
                    ) : (
                      order.items.map((item, i) => (
                        <div key={item._id || i} className="flex-between" style={{ padding: '8px 0', borderBottom: i < order.items.length - 1 ? '1px solid var(--border)' : 'none' }}>
                          <div style={{ flex: 1 }}>
                            <div className="font-medium text-sm">{item.name}</div>
                            <div className="text-xs text-muted">
                              x{item.quantity} @ Rs. {item.unitPrice}
                              {item.modifiers?.[0]?.options?.length > 0 && (
                                <span> · {item.modifiers[0].options.map(o => o.name).join(', ')}</span>
                              )}
                            </div>
                            {item.notes && <div className="text-xs text-muted" style={{ fontStyle: 'italic' }}>Note: {item.notes}</div>}
                          </div>
                          <div className="flex-center gap-4">
                            <span className="font-semibold text-sm">Rs. {item.totalPrice?.toLocaleString()}</span>
                            <div className="flex-center" style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                              <button className="btn btn-sm btn-ghost"
                                style={{ padding: '2px 6px', fontSize: 13, lineHeight: 1, borderRadius: 0, borderRight: '1px solid var(--border)' }}
                                onClick={async () => {
                                  if (item.quantity <= 1) {
                                    removeOrderItem(item._id);
                                  } else {
                                    try {
                                      const srcId = item._sourceOrderId || order._id;
                                      await orderAPI.decrementItem(srcId, item._id);
                                      await refreshMergedOrder();
                                    } catch (err) {
                                      toast.error('Failed to update quantity');
                                    }
                                  }
                                }}
                                title="Decrease quantity">−</button>
                              <span style={{ padding: '2px 8px', fontSize: 12, fontWeight: 600, minWidth: 20, textAlign: 'center' }}>{item.quantity}</span>
                              <button className="btn btn-sm btn-ghost"
                                style={{ padding: '2px 6px', fontSize: 13, lineHeight: 1, borderRadius: 0, borderLeft: '1px solid var(--border)' }}
                                onClick={() => {
                                  const mid = typeof item.menuItem === 'object' ? item.menuItem?._id : item.menuItem;
                                  const mi = menuItems.find(m => m._id === mid);
                                  if (mi) addItemSimple(mi);
                                }}
                                title="Increase quantity">+</button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                  <div style={{ borderTop: '1px solid var(--border)', padding: '12px 16px' }}>
                    <div style={{ marginBottom: 8 }}>
                      <div className="flex-center gap-8" style={{ marginBottom: 4 }}>
                        <select value={discountType} onChange={e => setDiscountType(e.target.value)}
                          style={{ flex: 1, padding: '4px 8px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', fontSize: 12 }}>
                          <option value="none">No discount</option>
                          <option value="flat">Flat Discount</option>
                          <option value="percentage">% Discount</option>
                        </select>
                        {discountType !== 'none' && (
                          <input type="number" placeholder={discountType === 'percentage' ? '%' : 'Rs.'}
                            value={discountValue} onChange={e => setDiscountValue(Number(e.target.value))}
                            style={{ width: 70, padding: '4px 8px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', fontSize: 12 }} />
                        )}
                      </div>
                      <div className="flex-center gap-8" style={{ marginBottom: 4 }}>
                        <input type="number" placeholder="Service charge" value={serviceCharge}
                          onChange={e => setServiceCharge(Number(e.target.value))}
                          style={{ flex: 1, padding: '4px 8px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', fontSize: 12 }} />
                        <label className="flex-center gap-4" style={{ fontSize: 11, whiteSpace: 'nowrap' }}>
                          <input type="checkbox" checked={taxExempt} onChange={e => setTaxExempt(e.target.checked)} /> No tax
                        </label>
                      </div>
                      <input placeholder="Coupon code" value={couponCode} onChange={e => setCouponCode(e.target.value)}
                        style={{ width: '100%', padding: '4px 8px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', fontSize: 12 }} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginBottom: 8, fontSize: 13 }}>
                      <div className="flex-between text-muted"><span>Subtotal (excl. VAT)</span><span>Rs. {baseSubtotal.toLocaleString()}</span></div>
                      <div className="flex-between text-muted"><span>VAT (13%)</span><span>Rs. {vatDisplay.toLocaleString()}</span></div>
                      {discAmount > 0 && <div className="flex-between" style={{ color: 'var(--danger)' }}><span>Discount</span><span>-Rs. {discAmount.toLocaleString()}</span></div>}
                      {serviceCharge > 0 && <div className="flex-between text-muted"><span>Service Charge</span><span>Rs. {serviceCharge.toLocaleString()}</span></div>}
                      <div className="flex-between font-bold" style={{ fontSize: 16, borderTop: '1px solid var(--border)', paddingTop: 6 }}>
                        <span>Total</span><span style={{ color: 'var(--primary)' }}>Rs. {finalTotal.toLocaleString()}</span>
                      </div>
                    </div>
                    <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: 12, fontSize: 14 }}
                      onClick={handlePay} disabled={!canProcessPayment || !order || order.items?.length === 0}>
                      {canProcessPayment ? `Pay - Rs. ${finalTotal.toLocaleString()}` : 'Process Payment'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {showPayment && (
          <div className="modal-overlay" onClick={() => setShowPayment(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">Payment</h3>
                <span style={{ fontSize: 22, fontWeight: 700, color: 'var(--primary)' }}>Rs. {finalTotal.toLocaleString()}</span>
                <button className="modal-close" onClick={() => setShowPayment(false)}>x</button>
              </div>
              {payments.map((p, idx) => (
                <div key={idx} className="grid grid-2" style={{ gap: 8, marginBottom: 8, padding: 12, border: '1px solid var(--border)', borderRadius: 'var(--radius)' }}>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label>Method</label>
                    <select value={p.method} onChange={e => updatePayment(idx, 'method', e.target.value)}>
                      {paymentMethods.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                    </select>
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label>Amount (Rs.)</label>
                    <input type="number" value={p.amount} onChange={e => updatePayment(idx, 'amount', Number(e.target.value))} />
                  </div>
                  {payments.length > 1 && (
                    <button className="btn btn-sm btn-ghost" style={{ color: 'var(--danger)', gridColumn: '1/-1' }} onClick={() => removePayment(idx)}>Remove</button>
                  )}
                </div>
              ))}
              <button className="btn btn-sm btn-outline" style={{ width: '100%', marginBottom: 12 }} onClick={addPayment}>+ Split Payment</button>
              <div className="flex-between" style={{ fontSize: 15, marginBottom: 12 }}>
                <span>Total</span><span className="font-bold">Rs. {finalTotal.toLocaleString()}</span>
              </div>
              <div className="flex-between" style={{ fontSize: 15, marginBottom: 16 }}>
                <span>Paid</span>
                <span className="font-bold" style={{ color: payments.reduce((s, p) => s + Number(p.amount), 0) >= finalTotal ? 'var(--success)' : 'var(--danger)' }}>
                  Rs. {payments.reduce((s, p) => s + Number(p.amount), 0).toLocaleString()}
                </span>
              </div>
              <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: 14 }}
                onClick={confirmPayment}>Confirm Payment</button>
            </div>
          </div>
        )}

        {showModifierModal && modifierItem && (
          <ModifierModal
            item={modifierItem}
            onConfirm={addToCartWithModifiers}
            onClose={() => { setShowModifierModal(false); setModifierItem(null); }}
          />
        )}

        {pendingReceipt && (
          <div className="modal-overlay" onClick={() => setPendingReceipt(null)}>
            <div className="modal" onClick={e => e.stopPropagation()}
              style={{ maxWidth: 380, padding: 0, overflow: 'hidden', borderRadius: 16 }}>
              <div style={{
                background: 'linear-gradient(135deg, var(--primary), #4338ca)',
                padding: '32px 28px 24px',
                textAlign: 'center',
                color: 'white',
              }}>
                <div style={{
                  width: 64, height: 64, borderRadius: '50%', background: 'rgba(255,255,255,0.2)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  margin: '0 auto 12px', fontSize: 32,
                }}>🧾</div>
                <h3 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>Print Bill</h3>
                <p style={{ margin: '4px 0 0', fontSize: 14, opacity: 0.85 }}>
                  Choose an option for the receipt
                </p>
              </div>
              <div style={{ padding: '20px 24px 24px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                <button className="btn btn-primary" onClick={() => {
                  printReceipt(pendingReceipt.order, pendingReceipt.payments);
                  setPendingReceipt(null);
                }} style={{ padding: '14px 24px', fontSize: 15, justifyContent: 'flex-start', gap: 12 }}>
                  <span style={{ fontSize: 20 }}>🖨️</span>
                  <span style={{ fontWeight: 600 }}>Print Receipt</span>
                </button>
                <button className="btn btn-outline" onClick={() => {
                  const o = pendingReceipt.order;
                  const ps = pendingReceipt.payments;
                  const sb = o.subtotal || 0;
                  const tv = taxExempt ? 0 : calcVat(sb);
                  const bs = taxExempt ? sb : calcBase(sb);
                  const dt = discountType === 'percentage' ? sb * discountValue / 100 : discountType === 'flat' ? discountValue : 0;
                  const ft = Math.max(0, sb - dt + serviceCharge);
                  const win = window.open('', 'Receipt', 'width=400,height=600');
                  win.document.write(buildReceiptHtml(o, ps, bs, tv, dt, ft));
                  win.document.close();
                  setPendingReceipt(null);
                }} style={{ padding: '14px 24px', fontSize: 15, justifyContent: 'flex-start', gap: 12 }}>
                  <span style={{ fontSize: 20 }}>👁️</span>
                  <span style={{ fontWeight: 600 }}>View Receipt</span>
                </button>
                <button className="btn btn-ghost" onClick={() => setPendingReceipt(null)}
                  style={{ padding: '14px 24px', fontSize: 15, justifyContent: 'flex-start', gap: 12, color: 'var(--text-muted)' }}>
                  <span style={{ fontSize: 20 }}>✕</span>
                  <span style={{ fontWeight: 500 }}>Skip</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default POSPage;
