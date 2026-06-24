import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { orderAPI } from '../../api/axios';
import { toast } from 'react-toastify';
import Sidebar from '../../components/common/Sidebar';

const statusColors = { pending: 'warning', confirmed: 'info', preparing: 'info', ready: 'success', served: 'success', completed: 'success', cancelled: 'danger', refunded: 'danger', hold: 'default' };

const activeStatuses = ['pending', 'confirmed', 'preparing'];

const printWindow = (title, html) => {
  const win = window.open('', title, 'width=400,height=600');
  win.document.write(`<html><head><title>${title}</title><style>body{font-family:monospace;padding:20px;font-size:12px}table{width:100%;border-collapse:collapse}td,th{padding:4px 2px;text-align:left}th{border-bottom:1px solid #000}.right{text-align:right}.center{text-align:center}.total{border-top:2px solid #000;font-weight:bold}hr{border:none;border-top:1px dashed #000}</style></head><body>${html}<script>window.print();window.close();</script></body></html>`);
  win.document.close();
};

const OrdersPage = () => {
  const { user } = useAuth();
  const canManageOrders = ['owner', 'manager', 'cashier'].includes(user?.role);
  const canVoidOrders = ['owner', 'manager', 'cashier', 'waiter'].includes(user?.role);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showOrderDetail, setShowOrderDetail] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => { fetchOrders(); }, []);

  const fetchOrders = async () => {
    try {
      const params = statusFilter !== 'all' ? { status: statusFilter } : {};
      const res = await orderAPI.getOrders(params);
      setOrders(res.data.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchOrders(); }, [statusFilter]);

  const viewOrder = async (id) => {
    try { const res = await orderAPI.getOrder(id); setSelectedOrder(res.data.data); setShowOrderDetail(true); }
    catch (err) { toast.error('Failed to load order'); }
  };

  const handleHold = async (id) => {
    try { await orderAPI.holdOrder(id); toast.success('Order held'); fetchOrders(); }
    catch (err) { toast.error('Failed to hold'); }
  };

  const handleVoid = async (id) => {
    const reason = prompt('Reason for voiding:');
    if (!reason) return;
    try { await orderAPI.voidOrder(id, { voidReason: reason }); toast.success('Order voided'); fetchOrders(); setShowOrderDetail(false); }
    catch (err) { toast.error('Failed to void'); }
  };

  const handleRefund = async (id) => {
    const reason = prompt('Reason for refund:');
    if (!reason) return;
    try { await orderAPI.refundOrder(id, { refundReason: reason }); toast.success('Order refunded'); fetchOrders(); setShowOrderDetail(false); }
    catch (err) { toast.error('Failed to refund'); }
  };

  const printKOT = (order) => {
    const itemsHtml = order.items.map(i =>
      `<tr><td>${i.name}${i.variant ? ` (${i.variant.name})` : ''}${i.modifiers?.[0]?.options?.map(o => `<br/>+ ${o.name}`).join('') || ''}${i.notes ? `<br/><em>${i.notes}</em>` : ''}</td><td class="right">x${i.quantity}</td></tr>`
    ).join('');
    printWindow('KOT',
      `<h2 class="center">KOT</h2>
      <p class="center">Order #${order.orderNumber}<br/>${order.type.toUpperCase()}${order.table?.number ? ` . Table ${order.table.number}` : ''}<br/>${new Date(order.createdAt).toLocaleString()}</p>
      <hr/><table>${itemsHtml}</table><hr/>
      <p class="center">This is a kitchen copy</p>`
    );
  };

  const printReceipt = (order) => {
    const itemsHtml = order.items.map(i =>
      `<tr><td>${i.name}${i.notes ? `<br/><em>${i.notes}</em>` : ''}</td><td class="right">x${i.quantity}</td><td class="right">Rs. ${(i.unitPrice * i.quantity).toLocaleString()}</td></tr>`
    ).join('');
    printWindow('Receipt',
      `<h2 class="center">${user?.tenant?.name || 'Cafe'}</h2>
      <p class="center">Receipt #${order.orderNumber}<br/>${new Date(order.createdAt).toLocaleString()}<br/>${order.type.toUpperCase()}${order.table?.number ? ` . Table ${order.table.number}` : ''}</p>
      <hr/><table><tr><th>Item</th><th class="right">Qty</th><th class="right">Amount</th></tr>${itemsHtml}</table><hr/>
      <div class="flex-between"><span>Subtotal</span><span>Rs. ${order.subtotal?.toLocaleString()}</span></div>
      ${order.discountAmount ? `<div class="flex-between" style="color:red">Discount<span>-Rs. ${order.discountAmount?.toLocaleString()}</span></div>` : ''}
      <div class="flex-between">VAT (13%)<span>Rs. ${order.taxAmount?.toLocaleString()}</span></div>
      ${order.serviceCharge ? `<div class="flex-between">Service Charge<span>Rs. ${order.serviceCharge?.toLocaleString()}</span></div>` : ''}
      <div class="flex-between total"><span>TOTAL</span><span>Rs. ${order.totalAmount?.toLocaleString()}</span></div>
      <hr/><div class="center">${order.payments?.map(p => `<div>${p.method.toUpperCase()}: Rs. ${p.amount?.toLocaleString()}</div>`).join('')}</div>
      <hr/><p class="center">Paid - Thank you!</p>`
    );
  };

  if (loading) return <div className="app-layout"><Sidebar /><main className="main-content"><div className="spinner" /></main></div>;

  const statusFilters = [
    { value: 'all', label: 'All' },
    { value: 'pending', label: 'Pending' },
    { value: 'confirmed', label: 'Confirmed' },
    { value: 'preparing', label: 'Preparing' },
    { value: 'ready', label: 'Ready' },
    { value: 'hold', label: 'Hold' },
  ];

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div className="topbar">
          <h2>Orders</h2>
          <div className="flex-center gap-12">
            <span className="text-sm text-muted">{user?.name}</span>
          </div>
        </div>
        <div className="page-content">
          <div className="toolbar">
            <div className="chip-group">
              {statusFilters.map(sf => (
                <button key={sf.value} className={`chip ${statusFilter === sf.value ? 'active' : ''}`} onClick={() => setStatusFilter(sf.value)}>
                  {sf.label} ({orders.filter(o => statusFilter === 'all' || o.status === sf.value).length})
                </button>
              ))}
            </div>
          </div>
          <div className="card" style={{ padding: 0 }}>
            {orders.length === 0 ? (
              <div className="empty-state"><h3>No orders found</h3></div>
            ) : (
              <div className="table-wrapper">
                <table>
                  <thead><tr><th>Order #</th><th>Type</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th><th>Table</th><th>Time</th><th className="text-right">Actions</th></tr></thead>
                  <tbody>{orders.map(o => (
                    <tr key={o._id} className={activeStatuses.includes(o.status) ? 'row-active' : ''}>
                      <td className="font-medium">#{o.orderNumber}</td>
                      <td className="text-sm" style={{ textTransform: 'capitalize' }}>{o.type}</td>
                      <td className="text-sm">{o.items?.length} items</td>
                      <td className="font-semibold">Rs. {o.totalAmount?.toLocaleString()}</td>
                      <td className="text-sm">{o.payments?.[0]?.method || '-'}</td>
                      <td><span className={`badge badge-${statusColors[o.status]}`}>{o.status}</span></td>
                      <td className="text-sm">{o.table?.number || '-'}</td>
                      <td className="text-sm text-muted">{new Date(o.createdAt).toLocaleTimeString()}</td>
                      <td><div className="flex gap-4" style={{ justifyContent: 'flex-end' }}>
                        <button className="btn btn-sm btn-outline" onClick={() => viewOrder(o._id)}>View</button>
                        {o.status === 'pending' && canManageOrders && (
                          <button className="btn btn-sm btn-warning" onClick={() => handleHold(o._id)}>Hold</button>
                        )}
                        {o.status === 'pending' && canVoidOrders && (
                          <button className="btn btn-sm btn-danger" onClick={() => handleVoid(o._id)}>Void</button>
                        )}
                      </div></td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {showOrderDetail && selectedOrder && (
          <div className="modal-overlay" onClick={() => setShowOrderDetail(false)}>
            <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <div className="flex gap-8 flex-center">
                  <h3 className="modal-title">Order #{selectedOrder.orderNumber}</h3>
                  <span className={`badge badge-${statusColors[selectedOrder.status]}`}>{selectedOrder.status}</span>
                </div>
                <button className="modal-close" onClick={() => setShowOrderDetail(false)}>x</button>
              </div>
              <div className="flex gap-16 text-sm text-muted mb-16" style={{ flexWrap: 'wrap' }}>
                <span>{new Date(selectedOrder.createdAt).toLocaleString()}</span>
                <span>{selectedOrder.type}</span>
                {selectedOrder.table && <span>Table {selectedOrder.table?.number || selectedOrder.table}</span>}
                {selectedOrder.customerName && <span>{selectedOrder.customerName}</span>}
              </div>
              <div className="table-wrapper mb-16">
                <table>
                  <thead><tr><th>Item</th><th>Modifiers</th><th>Notes</th><th>Qty</th><th>Price</th><th className="right">Total</th></tr></thead>
                  <tbody>{selectedOrder.items?.map((item, i) => (
                    <tr key={i}>
                      <td className="font-medium">{item.name}</td>
                      <td className="text-sm text-muted">{item.modifiers?.[0]?.options?.map(o => o.name).join(', ') || '-'}</td>
                      <td className="text-sm text-muted">{item.notes || '-'}</td>
                      <td>x{item.quantity}</td>
                      <td>Rs. {item.unitPrice}</td>
                      <td className="right font-semibold">Rs. {item.totalPrice}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }} className="mb-16">
                <div className="flex-between text-sm"><span>Subtotal</span><span>Rs. {selectedOrder.subtotal?.toLocaleString()}</span></div>
                {selectedOrder.discountAmount > 0 && <div className="flex-between text-sm" style={{ color: 'var(--danger)' }}><span>Discount{selectedOrder.couponCode ? ` (${selectedOrder.couponCode})` : ''}</span><span>-Rs. {selectedOrder.discountAmount?.toLocaleString()}</span></div>}
                <div className="flex-between text-sm"><span>VAT</span><span>Rs. {selectedOrder.taxAmount?.toLocaleString()}</span></div>
                <div className="flex-between font-bold" style={{ fontSize: 18, borderTop: '1px solid var(--border)', paddingTop: 8 }}><span>Total</span><span>Rs. {selectedOrder.totalAmount?.toLocaleString()}</span></div>
              </div>
              {selectedOrder.payments?.length > 0 && (
                <div className="mb-16">
                  <div className="section-title">Payments</div>
                  {selectedOrder.payments.map((p, i) => (
                    <div key={i} className="flex-between text-sm" style={{ padding: '4px 0' }}>
                      <span>{p.method} {p.status === 'refunded' ? '(Refunded)' : ''}</span>
                      <span className="font-semibold">Rs. {p.amount?.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex gap-8" style={{ flexWrap: 'wrap' }}>
                <button className="btn btn-sm btn-outline" onClick={() => printKOT(selectedOrder)}>Print KOT</button>
                <button className="btn btn-sm btn-outline" onClick={() => printReceipt(selectedOrder)}>Print Receipt</button>
                {canManageOrders && selectedOrder.status !== 'cancelled' && selectedOrder.status !== 'refunded' && (
                  <>
                    <button className="btn btn-sm btn-warning" onClick={() => handleHold(selectedOrder._id)}>Hold</button>
                    <button className="btn btn-sm btn-danger" onClick={() => handleRefund(selectedOrder._id)}>Refund</button>
                  </>
                )}
                {canVoidOrders && selectedOrder.status !== 'cancelled' && selectedOrder.status !== 'refunded' && (
                  <button className="btn btn-sm btn-danger" onClick={() => handleVoid(selectedOrder._id)}>Void</button>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default OrdersPage;
